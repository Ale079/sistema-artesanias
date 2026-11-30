-- ============================================================
--  BASE DE DATOS: Artesanías Peninsulares  (v2 — post-auditoría)
--  Motor: PostgreSQL
--  Script completo y autocontenido: crea la BD, extensiones,
--  tablas, índices, triggers, procedimiento, función, vista,
--  comentarios de documentación e inserciones de ejemplo.
--
--  CÓMO EJECUTAR:
--   * En psql:   ejecuta este archivo completo (usa el \c de abajo).
--   * En pgAdmin: ejecuta primero SOLO la línea CREATE DATABASE,
--                 luego CONÉCTATE a "artesanias_peninsulares" y
--                 ejecuta el resto del script.
-- ============================================================

-- ============================================================
--  1) CREAR LA BASE DE DATOS
-- ============================================================
DROP DATABASE IF EXISTS artesanias_peninsulares;
CREATE DATABASE artesanias_peninsulares;

-- Conéctate a la base recién creada (línea de psql; en pgAdmin cámbiate manualmente):
\c artesanias_peninsulares

-- ============================================================
--  2) EXTENSIONES
--  pgcrypto: para hashear contraseñas con bcrypt (crypt + gen_salt).
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
--  3) CREAR LAS TABLAS
-- ============================================================

-- Usuarios (clientes y administradores)
CREATE TABLE usuarios (
  id       SERIAL PRIMARY KEY,
  nombre   TEXT NOT NULL,
  email    TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,   -- hash bcrypt (ver inserciones); NUNCA texto plano
  rol      TEXT NOT NULL DEFAULT 'Cliente' CHECK (rol IN ('Admin', 'Cliente')),
  creado   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Proveedores (catálogo normalizado; evita nombres libres inconsistentes)
CREATE TABLE proveedores (
  id       SERIAL PRIMARY KEY,
  nombre   TEXT NOT NULL UNIQUE,
  contacto TEXT,
  telefono TEXT,
  email    TEXT
);

-- Productos del catálogo
CREATE TABLE productos (
  id          SERIAL PRIMARY KEY,
  nombre      TEXT NOT NULL,
  categoria   TEXT NOT NULL,
  precio      NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (precio >= 0),
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  descripcion TEXT,
  creado      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Imágenes de producto (tabla propia: 1NF, orden y foto principal explícitos)
CREATE TABLE producto_imagenes (
  id           SERIAL PRIMARY KEY,
  producto_id  INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  url          TEXT NOT NULL,
  orden        INTEGER NOT NULL DEFAULT 0 CHECK (orden >= 0),
  es_principal BOOLEAN NOT NULL DEFAULT false,
  alt_text     TEXT,
  -- Dos fotos del mismo producto no pueden ocupar la misma posición.
  -- DEFERRABLE: permite intercambiar posiciones (reordenar) dentro de
  -- una misma transacción sin violar la restricción a mitad del camino.
  CONSTRAINT uq_producto_orden UNIQUE (producto_id, orden) DEFERRABLE INITIALLY DEFERRED
);

-- Garantiza a nivel de base de datos que haya A LO MÁS una imagen
-- principal por producto (índice único parcial).
CREATE UNIQUE INDEX uq_producto_imagen_principal
  ON producto_imagenes (producto_id)
  WHERE es_principal = true;

-- Ventas (encabezado). El total lo mantiene sincronizado un trigger
-- y el folio se genera automáticamente a partir de una secuencia.
CREATE SEQUENCE seq_folio START 1001;

CREATE TABLE ventas (
  id          SERIAL PRIMARY KEY,
  folio       TEXT NOT NULL UNIQUE DEFAULT ('FAC-' || nextval('seq_folio')),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT now(),
  total       NUMERIC(10,2) NOT NULL DEFAULT 0,
  metodo_pago TEXT NOT NULL DEFAULT 'Tarjeta'
              CHECK (metodo_pago IN ('Tarjeta', 'Efectivo', 'Transferencia')),
  usuario_id  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Renglones de cada venta
CREATE TABLE venta_items (
  id          SERIAL PRIMARY KEY,
  venta_id    INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id INTEGER REFERENCES productos(id) ON DELETE SET NULL,
  nombre      TEXT NOT NULL,          -- snapshot histórico (ver COMMENT)
  cantidad    INTEGER NOT NULL CHECK (cantidad > 0),
  subtotal    NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0)
);

-- Compras a proveedores (egresos / entrada de mercancía)
CREATE TABLE compras (
  id              SERIAL PRIMARY KEY,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  descripcion     TEXT NOT NULL,      -- snapshot histórico del nombre del producto
  categoria       TEXT NOT NULL,      -- snapshot histórico de la categoría
  monto           NUMERIC(10,2) NOT NULL CHECK (monto >= 0),
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0),
  proveedor_id    INTEGER REFERENCES proveedores(id) ON DELETE SET NULL,
  producto_id     INTEGER REFERENCES productos(id) ON DELETE SET NULL
);

-- Favoritos por usuario
CREATE TABLE favoritos (
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  PRIMARY KEY (usuario_id, producto_id)
);

-- Tarjeta de pago por usuario.
-- Cumple PCI DSS: NO se almacena el número completo (PAN); solo los
-- últimos 4 dígitos, la marca y el token del proveedor de pagos.
CREATE TABLE tarjetas (
  usuario_id  INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  ultimos_4   VARCHAR(4)  NOT NULL,
  tipo        VARCHAR(20) NOT NULL,   -- 'Visa', 'MasterCard', 'Amex'...
  token_pago  TEXT        NOT NULL,   -- token emitido por el gateway de pago
  vencimiento DATE        NOT NULL,   -- último día del mes de vencimiento
  creado      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
--  4) ÍNDICES
--  PostgreSQL NO indexa automáticamente las llaves foráneas;
--  sin estos índices, los JOIN y los ON DELETE degradan a seq_scan.
-- ============================================================
CREATE INDEX idx_ventas_usuario_id            ON ventas(usuario_id);
CREATE INDEX idx_venta_items_venta_id         ON venta_items(venta_id);
CREATE INDEX idx_venta_items_producto_id      ON venta_items(producto_id);
CREATE INDEX idx_compras_producto_id          ON compras(producto_id);
CREATE INDEX idx_compras_proveedor_id         ON compras(proveedor_id);
CREATE INDEX idx_favoritos_producto_id        ON favoritos(producto_id);
CREATE INDEX idx_producto_imagenes_producto_id ON producto_imagenes(producto_id);

-- Índices para filtros por rango de fecha y ORDER BY fecha DESC (reportes)
CREATE INDEX idx_ventas_fecha  ON ventas(fecha DESC);
CREATE INDEX idx_compras_fecha ON compras(fecha DESC);

-- Navegación por categoría: el filtro más frecuente de la tienda
CREATE INDEX idx_productos_categoria ON productos(categoria);

-- ============================================================
--  5) TRIGGERS
-- ============================================================

-- 5.1 Descuento de stock ATÓMICO al registrar un renglón de venta.
--     El WHERE stock >= cantidad evita la condición de carrera
--     (overselling) bajo concurrencia: la fila queda bloqueada y la
--     condición se reevalúa sobre el valor más reciente.
--     El CHECK (stock >= 0) de la tabla actúa como red de seguridad
--     final para cualquier otro UPDATE manual.
CREATE OR REPLACE FUNCTION fn_descontar_stock()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE productos
     SET stock = stock - NEW.cantidad
   WHERE id = NEW.producto_id
     AND stock >= NEW.cantidad;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Stock insuficiente para el producto id %.', NEW.producto_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_descontar_stock
AFTER INSERT ON venta_items
FOR EACH ROW
EXECUTE FUNCTION fn_descontar_stock();

-- 5.2 Mantiene ventas.total sincronizado con la suma de sus renglones,
--     ante INSERT, UPDATE o DELETE en venta_items. Así el total nunca
--     queda desactualizado respecto al detalle.
CREATE OR REPLACE FUNCTION fn_sincronizar_total_venta()
RETURNS TRIGGER AS $$
DECLARE
  v_venta_id INTEGER;
BEGIN
  v_venta_id := COALESCE(NEW.venta_id, OLD.venta_id);

  UPDATE ventas
     SET total = (SELECT COALESCE(SUM(subtotal), 0)
                    FROM venta_items
                   WHERE venta_id = v_venta_id)
   WHERE id = v_venta_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sincronizar_total_venta
AFTER INSERT OR UPDATE OR DELETE ON venta_items
FOR EACH ROW
EXECUTE FUNCTION fn_sincronizar_total_venta();

-- ============================================================
--  6) PROCEDIMIENTO ALMACENADO
-- ============================================================

-- Registra una compra a proveedor y suma el stock al inventario.
-- Guarda nombre/categoría del producto como snapshot histórico:
-- si el producto se renombra o se elimina (FK ON DELETE SET NULL),
-- el registro de la compra conserva qué se compró.
CREATE OR REPLACE PROCEDURE sp_registrar_compra(
  p_producto_id     INTEGER,
  p_cantidad        INTEGER,
  p_precio_unitario NUMERIC,
  p_proveedor_id    INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_nombre    TEXT;
  v_categoria TEXT;
BEGIN
  SELECT nombre, categoria INTO v_nombre, v_categoria
    FROM productos WHERE id = p_producto_id;

  IF v_nombre IS NULL THEN
    RAISE EXCEPTION 'No existe el producto id %.', p_producto_id;
  END IF;

  INSERT INTO compras (descripcion, categoria, monto, cantidad, precio_unitario, proveedor_id, producto_id)
  VALUES (v_nombre, v_categoria, p_cantidad * p_precio_unitario, p_cantidad, p_precio_unitario, p_proveedor_id, p_producto_id);

  UPDATE productos SET stock = stock + p_cantidad WHERE id = p_producto_id;
END;
$$;

-- ============================================================
--  7) FUNCIÓN
-- ============================================================

-- Utilidad neta = suma de ventas - suma de compras.
CREATE OR REPLACE FUNCTION fn_utilidad_neta()
RETURNS NUMERIC
LANGUAGE sql
AS $$
  SELECT COALESCE((SELECT SUM(total) FROM ventas), 0)
       - COALESCE((SELECT SUM(monto) FROM compras), 0);
$$;

-- ============================================================
--  8) VISTA: productos más vendidos
--  Agrupa por p.id (no por nombre) para no fusionar productos
--  distintos que compartan nombre.
-- ============================================================
CREATE OR REPLACE VIEW vista_mas_vendidos AS
SELECT p.id,
       p.nombre,
       SUM(vi.cantidad) AS unidades_vendidas
  FROM venta_items vi
  JOIN productos p ON p.id = vi.producto_id
 GROUP BY p.id, p.nombre
 ORDER BY unidades_vendidas DESC;

-- ============================================================
--  9) DOCUMENTACIÓN (COMMENT ON)
-- ============================================================
COMMENT ON TABLE usuarios  IS 'Clientes y administradores del sistema.';
COMMENT ON COLUMN usuarios.password IS 'Hash bcrypt generado con pgcrypto (crypt + gen_salt). Nunca almacenar texto plano.';
COMMENT ON COLUMN usuarios.rol IS 'Rol del usuario: Admin (gestión total) o Cliente (solo compra).';

COMMENT ON TABLE proveedores IS 'Catálogo de artesanos/proveedores a quienes se les compra mercancía.';

COMMENT ON TABLE productos IS 'Catálogo de artesanías a la venta. El stock solo cambia vía compras (entra) y ventas (sale).';
COMMENT ON COLUMN productos.stock IS 'Existencias actuales. Protegido por CHECK >= 0 y descuento atómico en trigger.';

COMMENT ON TABLE producto_imagenes IS 'Fotos de cada producto (1NF): una fila por imagen, con orden y foto principal.';

COMMENT ON TABLE ventas IS 'Cabecera de cada venta. El total lo sincroniza trg_sincronizar_total_venta con venta_items.';
COMMENT ON COLUMN ventas.total IS 'Caché de rendimiento: SUM(venta_items.subtotal), mantenido por trigger. No editar a mano.';
COMMENT ON COLUMN ventas.folio IS 'Folio consecutivo autogenerado (FAC-####) mediante la secuencia seq_folio.';

COMMENT ON TABLE venta_items IS 'Detalle (renglones) de cada venta.';
COMMENT ON COLUMN venta_items.nombre IS 'Nombre del producto AL MOMENTO de la venta (denormalizado a propósito para preservar el histórico si el producto se renombra o elimina).';

COMMENT ON TABLE compras IS 'Compras a proveedores: registran el egreso y aumentan el stock (vía sp_registrar_compra).';
COMMENT ON COLUMN compras.descripcion IS 'Nombre del producto AL MOMENTO de la compra (snapshot histórico, mismo criterio que venta_items.nombre).';

COMMENT ON TABLE favoritos IS 'Productos marcados como favoritos por cada usuario (PK compuesta evita duplicados).';

COMMENT ON TABLE tarjetas IS 'Método de pago del usuario. Por PCI DSS no se guarda el número completo: solo últimos 4 dígitos, marca y token del gateway de pagos.';
COMMENT ON COLUMN tarjetas.vencimiento IS 'Fecha real (DATE): último día del mes de vencimiento de la tarjeta.';

-- ============================================================
--  10) INSERCIONES (datos de ejemplo)
-- ============================================================

-- Usuarios: contraseñas hasheadas con bcrypt (costo 10)
INSERT INTO usuarios (nombre, email, password, rol) VALUES
  ('Administrador', 'admin@artesanias.com', crypt('123',    gen_salt('bf', 10)), 'Admin'),
  ('Cliente Demo',  'cliente@correo.com',   crypt('123456', gen_salt('bf', 10)), 'Cliente');

-- Proveedores
INSERT INTO proveedores (nombre, contacto, telefono) VALUES
  ('Taller Doña María', 'María Uc', '999-123-4567');

-- Productos
INSERT INTO productos (nombre, categoria, precio, stock, descripcion) VALUES
  ('Hamaca de Algodón XL',      'Textiles',   1200, 15, 'Tejida a mano en algodón por artesanos yucatecos.'),
  ('Alebrije de Madera Grande', 'Decoración',  850,  8, 'Figura artesanal tallada y pintada a mano.'),
  ('Guayabera de Lino M',       'Ropa',        950, 20, 'Guayabera clásica de lino fresco con bordados.');

-- Imágenes de producto (una fila por foto)
INSERT INTO producto_imagenes (producto_id, url, orden, es_principal, alt_text) VALUES
  (1, 'https://ejemplo.com/fotos/hamaca-1.jpg', 0, true,  'Hamaca de algodón color crudo'),
  (1, 'https://ejemplo.com/fotos/hamaca-2.jpg', 1, false, 'Detalle del tejido de la hamaca');

-- Compra a proveedor (usa el PROCEDIMIENTO; suma 5 al stock de la hamaca → 20)
CALL sp_registrar_compra(1, 5, 600, 1);

-- Venta de ejemplo. OJO: ni el folio ni el total se insertan a mano:
-- el folio lo genera la secuencia (queda 'FAC-1001'), el total lo
-- calcula trg_sincronizar_total_venta al insertar los renglones,
-- y trg_descontar_stock descuenta el stock (hamaca: 20 → 19).
INSERT INTO ventas (metodo_pago, usuario_id)
VALUES ('Tarjeta', 2);

INSERT INTO venta_items (venta_id, producto_id, nombre, cantidad, subtotal)
VALUES (1, 1, 'Hamaca de Algodón XL', 1, 1200);

-- Favorito y tarjeta de ejemplo (sin PAN: solo últimos 4 + marca + token)
INSERT INTO favoritos (usuario_id, producto_id) VALUES (2, 2);
INSERT INTO tarjetas (usuario_id, ultimos_4, tipo, token_pago, vencimiento)
VALUES (2, '1111', 'Visa', 'tok_demo_4x1w9', DATE '2028-12-31');

-- ============================================================
--  CONSULTAS DE PRUEBA (opcionales)
-- ============================================================
-- SELECT * FROM productos;                      -- hamaca debe tener stock 19
-- SELECT folio, total FROM ventas;              -- 'FAC-1001' (generado por secuencia) con total 1200 (calculado por trigger)
-- SELECT fn_utilidad_neta();                    -- 1200 - 3000 = -1800
-- SELECT * FROM vista_mas_vendidos;
--
-- Verificar login (compara contra el hash):
-- SELECT id, nombre FROM usuarios
--  WHERE email = 'cliente@correo.com'
--    AND password = crypt('123456', password);
--
-- Tarjetas vencidas (ahora sí consultable con SQL de fechas):
-- SELECT u.nombre, t.ultimos_4 FROM tarjetas t
--   JOIN usuarios u ON u.id = t.usuario_id
--  WHERE t.vencimiento < CURRENT_DATE;

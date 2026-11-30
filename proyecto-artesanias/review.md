# Auditoría de Base de Datos — PostgreSQL

## Resumen Ejecutivo

Esta es la tercera iteración del esquema y **la calidad es notablemente alta**. Todos los hallazgos críticos y moderados de las auditorías anteriores (contraseñas en texto plano, tarjetas sin PCI DSS, fechas como `TEXT`, vista agrupada por nombre, total sin sincronizar, índices faltantes, redundancias en `compras`, tablas de imágenes, `metodo_pago` libre, folio nullable, etc.) fueron corregidos en su totalidad. El equipo no solo aplicó las correcciones, sino que en varios casos las mejoró con decisiones de diseño avanzadas como `DEFERRABLE INITIALLY DEFERRED` en la restricción de orden de imágenes, índices únicos parciales para foto principal, y `CHECK` constraints en todas las columnas numéricas.

El esquema actual está **en condiciones de producción profesional** para un sistema de mediana carga. La integridad referencial es impecable, los tipos de datos son óptimos, la documentación in-situ es ejemplar, y se cubrieron los patrones de consulta más frecuentes con índicios. No hay hallazgos críticos.

Los puntos que persisten son **tres refinamientos moderados** — dos en la tabla `tarjetas` (falta de `CHECK` en `tipo` y en longitud de `ultimos_4`) y un caso borde en el trigger de sincronización de totales cuando se reasigna un ítem a otra venta — más un puñado de sugerencias leves que no bloquean ningún escenario de uso real. La prioridad recomendada es atender los moderados antes de pasar a producción.

---

## Hallazgos

### 🔴 Críticos

_No se detectaron hallazgos críticos en esta versión._ El esquema ha sido saneado por completo tras dos iteraciones de auditoría.

---

### 🟡 Moderados

_Problemas importantes que deben corregirse, pero cuyo impacto es manejable a corto plazo._

1. **`tarjetas.tipo` no tiene restricción de valores válidos**
   - **Ubicación**: `tarjetas.tipo` / línea 134
   - **Problema**: La columna `tipo` es `VARCHAR(20) NOT NULL` sin `CHECK`. Almacena la marca de la tarjeta ("Visa", "MasterCard", "Amex"…), pero cualquier string es aceptado: `'visa'`, `'VISA'`, `'Master card'`, `'American Express'`, `'desconocido'`. No hay control de calidad del dato.
   - **Impacto**: Reportes de métodos de pago por tipo de tarjeta contendrán categorías inconsistentes (ej. "Visa" vs "visa" como dos filas separadas). Requiere limpieza manual antes de cualquier análisis. Imposible agregar una constraint después si hay datos sucios.
   - **Recomendación**: Agregar un `CHECK` con las marcas soportadas, o crear una tabla catálogo `tipos_tarjeta` referenciada por FK. La tabla catálogo es más flexible si pueden aparecer nuevas marcas.
   - **Código sugerido (CHECK directo)**:
     ```sql
     ALTER TABLE tarjetas
       ADD CONSTRAINT ck_tipo_tarjeta CHECK
         (tipo IN ('Visa', 'MasterCard', 'Amex', 'Discover'));
     ```
     **Variante con catálogo**:
     ```sql
     CREATE TABLE tipos_tarjeta (
       id     SERIAL PRIMARY KEY,
       nombre TEXT NOT NULL UNIQUE
     );
     INSERT INTO tipos_tarjeta (nombre) VALUES ('Visa'), ('MasterCard'), ('Amex');
     ALTER TABLE tarjetas
       ADD COLUMN tipo_id INTEGER REFERENCES tipos_tarjeta(id) ON DELETE SET NULL;
     CREATE INDEX idx_tarjetas_tipo_id ON tarjetas(tipo_id);
     -- Migrar: UPDATE tarjetas SET tipo_id = (SELECT id FROM tipos_tarjeta WHERE nombre = tipo);
     -- Luego eliminar columna tipo VARCHAR.
     ```

2. **`tarjetas.ultimos_4` no valida longitud ni formato**
   - **Ubicación**: `tarjetas.ultimos_4` / línea 133
   - **Problema**: La columna es `VARCHAR(4)`, que acepta strings de 0 a 4 caracteres. Podría almacenar `'123'`, `'12'`, `''`, o incluso `'12X!'`. No hay ninguna garantía de que contenga exactamente 4 dígitos numéricos como requiere el estándar de últimos 4 dígitos del PAN.
   - **Impacto**: Datos sucios: si por un error de aplicación se guardan 3 dígitos, el frontend mostraría "•••• 123" en vez de "•••• 0123" y el usuario no reconocería su tarjeta. Enmascaramiento inconsistente.
   - **Recomendación**: Agregar `CHECK (ultimos_4 ~ '^\d{4}$')` para garantizar exactamente 4 dígitos.
   - **Código sugerido**:
     ```sql
     ALTER TABLE tarjetas
       ADD CONSTRAINT ck_ultimos_4 CHECK (ultimos_4 ~ '^\d{4}$');
     ```

3. **`fn_sincronizar_total_venta` no recalcula ambas ventas si se reasigna `venta_items.venta_id`**
   - **Ubicación**: `fn_sincronizar_total_venta` / líneas 194-209
   - **Problema**: La función usa `COALESCE(NEW.venta_id, OLD.venta_id)` para determinar qué venta recalcular. Si alguien ejecuta `UPDATE venta_items SET venta_id = 2 WHERE id = 1` (moviendo un ítem de la venta 1 a la venta 2), la función solo recalcula la venta 2 (el `NEW.venta_id`). La venta 1 (origen) queda con un `total` desactualizado, pues perdió un ítem pero su total no se redujo.
   - **Impacto**: Inconsistencia silenciosa. El total de la venta original queda inflado. Si esta operación ocurre excepcionalmente (ej. fusión de ventas, corrección administrativa), el error pasa desapercibido y se arrastra a reportes financieros.
   - **Recomendación**: Detectar el caso de `UPDATE` con cambio de `venta_id` y recalcular ambas ventas (origen y destino).
   - **Código sugerido**:
     ```sql
     CREATE OR REPLACE FUNCTION fn_sincronizar_total_venta()
     RETURNS TRIGGER AS $$
     BEGIN
       IF TG_OP = 'UPDATE' AND NEW.venta_id IS DISTINCT FROM OLD.venta_id THEN
         -- Recalcular venta de origen (perdió un ítem)
         UPDATE ventas
            SET total = (SELECT COALESCE(SUM(subtotal), 0)
                          FROM venta_items
                         WHERE venta_id = OLD.venta_id)
          WHERE id = OLD.venta_id;
         -- Recalcular venta de destino (ganó un ítem)
         UPDATE ventas
            SET total = (SELECT COALESCE(SUM(subtotal), 0)
                          FROM venta_items
                         WHERE venta_id = NEW.venta_id)
          WHERE id = NEW.venta_id;
       ELSE
         -- INSERT, DELETE o UPDATE sin cambio de venta
         UPDATE ventas
            SET total = (SELECT COALESCE(SUM(subtotal), 0)
                          FROM venta_items
                         WHERE venta_id = COALESCE(NEW.venta_id, OLD.venta_id))
          WHERE id = COALESCE(NEW.venta_id, OLD.venta_id);
       END IF;

       RETURN COALESCE(NEW, OLD);
     END;
     $$ LANGUAGE plpgsql;
     ```

---

### 🔵 Leves / Sugerencias

_Buenas prácticas que mejorarían la calidad del código o prepararían la base para crecimiento futuro._

1. **`tarjetas` limita a una tarjeta por usuario (PK = `usuario_id`)**
   - **Ubicación**: `tarjetas.usuario_id` / línea 132
   - **Problema**: La PK sobre `usuario_id` restringe a exactamente un registro de tarjeta por usuario. En un sistema real los usuarios suelen tener varias tarjetas. La `tarjetas.tipo` como VARCHAR(20) sugiere que se espera soportar al menos Visa, MasterCard y Amex, que son mutuamente excluyentes — un usuario podría querer registrar más de una.
   - **Impacto**: Los usuarios no pueden guardar múltiples métodos de pago. Para soportarlo, habrá que migrar datos y cambiar la PK, una operación bloqueante en producción.
   - **Recomendación**: Cambiar la PK a un `SERIAL` y agregar `usuario_id` como FK indexada. Siendo una mejora estructural, el esfuerzo es medio pero el beneficio es eliminar una limitación de negocio.
   - **Código sugerido**:
     ```sql
     CREATE TABLE tarjetas_v2 (
       id          SERIAL PRIMARY KEY,
       usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
       ultimos_4   VARCHAR(4)  NOT NULL CHECK (ultimos_4 ~ '^\d{4}$'),
       tipo        VARCHAR(20) NOT NULL CHECK (tipo IN ('Visa', 'MasterCard', 'Amex')),
       token_pago  TEXT        NOT NULL,
       vencimiento DATE        NOT NULL,
       creado      TIMESTAMPTZ NOT NULL DEFAULT now()
     );
     CREATE INDEX idx_tarjetas_usuario_id ON tarjetas_v2(usuario_id);
     ```

2. **`sp_registrar_compra` no valida existencia del proveedor**
   - **Ubicación**: `sp_registrar_compra` / líneas 224-248
   - **Problema**: El procedimiento valida que el producto exista (con `RAISE EXCEPTION` si `v_nombre IS NULL`) pero no valida que `p_proveedor_id` corresponda a un proveedor existente. Si se pasa un `proveedor_id` inválido, la inserción en `compras` falla con un mensaje de violación de FK genérico de PostgreSQL, que es menos claro para el usuario o la aplicación.
   - **Impacto**: Mensaje de error poco descriptivo: `insert or update on table "compras" violates foreign key constraint "compras_proveedor_id_fkey"`. Dificulta la depuración en logs de aplicación.
   - **Recomendación**: Agregar una validación explícita similar a la del producto.
   - **Código sugerido**:
     ```sql
     CREATE OR REPLACE PROCEDURE sp_registrar_compra(
       p_producto_id     INTEGER,
       p_cantidad        INTEGER,
       p_precio_unitario NUMERIC,
       p_proveedor_id    INTEGER
     )
     LANGUAGE plpgsql
     AS $$
     DECLARE
       v_nombre      TEXT;
       v_categoria   TEXT;
       v_proveedor   TEXT;
     BEGIN
       SELECT nombre, categoria INTO v_nombre, v_categoria
         FROM productos WHERE id = p_producto_id;
       IF v_nombre IS NULL THEN
         RAISE EXCEPTION 'No existe el producto id %.', p_producto_id;
       END IF;

       SELECT nombre INTO v_proveedor
         FROM proveedores WHERE id = p_proveedor_id;
       IF v_proveedor IS NULL THEN
         RAISE EXCEPTION 'No existe el proveedor id %.', p_proveedor_id;
       END IF;

       INSERT INTO compras (descripcion, categoria, monto, cantidad, precio_unitario, proveedor_id, producto_id)
       VALUES (v_nombre, v_categoria, p_cantidad * p_precio_unitario, p_cantidad, p_precio_unitario, p_proveedor_id, p_producto_id);

       UPDATE productos SET stock = stock + p_cantidad WHERE id = p_producto_id;
     END;
     $$;
     ```

3. **`fn_utilidad_neta` ejecuta dos subconsultas independientes**
   - **Ubicación**: `fn_utilidad_neta` / líneas 258-261
   - **Problema**: La función ejecuta dos subconsultas correlacionadas. Con volumen de datos bajo es irrelevante; con millones de registros implicaría dos scans completos de `ventas` y `compras`. Una sola consulta con `UNION ALL` haría un único scan de cada tabla o un append paralelo.
   - **Impacto**: Marginal hoy. No requiere cambio inmediato, pero es un patrón a evitar cuando se replique en otras funciones del sistema.
   - **Recomendación**: Refactorizar a una sola consulta (sugerencia pedagógica, no blocker).
   - **Código sugerido**:
     ```sql
     CREATE OR REPLACE FUNCTION fn_utilidad_neta()
     RETURNS NUMERIC
     LANGUAGE sql
     AS $$
       SELECT COALESCE(SUM(CASE WHEN tipo = 'venta'  THEN monto ELSE 0 END), 0)
            - COALESCE(SUM(CASE WHEN tipo = 'compra' THEN monto ELSE 0 END), 0)
         FROM (
           SELECT 'venta' AS tipo, total AS monto FROM ventas
           UNION ALL
           SELECT 'compra', monto FROM compras
         ) AS flujos;
     $$;
     ```

4. **Nombre de tabla `tarjetas` restrictivo para futuros métodos de pago**
   - **Ubicación**: `tarjetas` / línea 131
   - **Problema**: La tabla se llama `tarjetas` pero conceptualmente representa "métodos de pago del usuario". Si en el futuro se agregan PayPal, Mercado Pago, transferencia bancaria recurrente, etc., el nombre `tarjetas` queda chico y toca renombrar o crear tablas paralelas.
   - **Impacto**: Deuda de naming que requerirá refactor si el sistema amplía medios de pago. Esfuerzo de cambio: bajo ahora, medio después (migraciones, código de aplicación, consultas).
   - **Recomendación**: Renombrar a `metodos_pago` o `pagos_usuario` antes de que haya datos reales en producción.
   - **Código sugerido**:
     ```sql
     ALTER TABLE tarjetas RENAME TO metodos_pago;
     -- O crear desde cero si aún no hay datos y eliminar la tabla vieja.
     ```

---

## Resumen de Recomendaciones

| Prioridad | Hallazgo | Esfuerzo | Impacto |
| --------- | -------- | -------- | ------- |
| 🟡 Moderado | `tarjetas.tipo` sin `CHECK` de valores válidos | Bajo | Medio |
| 🟡 Moderado | `tarjetas.ultimos_4` sin validación de 4 dígitos | Bajo | Medio |
| 🟡 Moderado | Trigger de total no recalcula venta origen si se reasigna `venta_id` | Bajo | Alto |
| 🔵 Leve | `tarjetas` limitada a una tarjeta por usuario (PK = `usuario_id`) | Medio | Bajo |
| 🔵 Leve | `sp_registrar_compra` no valida existencia del proveedor | Bajo | Bajo |
| 🔵 Leve | `fn_utilidad_neta` con dos subconsultas | Bajo | Bajo |
| 🔵 Leve | Nombre `tarjetas` restrictivo para otros métodos de pago | Bajo | Bajo |

---

## Checklist de Buenas Prácticas

- [x] Normalización al menos 3FN — **Sí**: el esquema está en 3FN. Las columnas snapshot (`venta_items.nombre`, `compras.descripcion`, `compras.categoria`) son SCD Type 0 intencionales, documentadas con `COMMENT ON`.
- [x] Claves foráneas con `REFERENCES` y tipos consistentes — **Sí**: todas las FK existen y los tipos coinciden (`INTEGER ↔ SERIAL`). Coincidencia perfecta.
- [x] Índices en todas las columnas de `JOIN` y `WHERE` frecuentes — **Sí**: índices en todas las FK, en `fecha`, y en `productos.categoria`. Cobertura completa.
- [x] Tipos de datos óptimos (nada de fechas en `VARCHAR`) — **Sí**: `vencimiento` es `DATE`, `precio` es `NUMERIC`, `stock` es `INTEGER`, `cantidad` es `INTEGER`. Sin errores de tipo.
- [x] `NOT NULL` donde corresponda — **Sí**: todas las columnas que semánticamente lo requieren tienen `NOT NULL`. Las columnas opcionales (`descripcion`, `alt_text`, `contacto`) son nullable por naturaleza.
- [x] `ON DELETE` / `ON UPDATE` definidos explícitamente — **Sí**: todas las FK tienen `ON DELETE`. Ninguna requiere `ON UPDATE` porque todas las PKs son `SERIAL` (nunca cambian).
- [x] Sin `SELECT *` en vistas o funciones — **Sí**: todas las consultas usan proyección explícita de columnas.
- [x] Particionamiento evaluado para tablas grandes — **Evaluado, no requerido hoy**: el volumen de `ventas` y `venta_items` para una tienda de artesanías regional no justifica particionamiento en el corto plazo. Monitorear crecimiento y evaluar si se superan los 5M de registros.
- [x] Comentarios en tablas y columnas (documentación mínima) — **Sí**: 16 `COMMENT ON` distribuidos en todas las tablas y columnas clave. Documentación ejemplar, incluyendo decisiones de diseño (snapshots históricos, caché de total, etc.).

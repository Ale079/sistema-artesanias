import { useMemo, useState } from 'react';
import { BarChart3, TrendingUp, DollarSign, PackageCheck, Wallet, ArrowDownCircle, Download, Printer } from 'lucide-react';
import { useAdmin } from '../application/AdminContext';
import { useCatalog } from '../application/CatalogContext';
import { ingresosTotales, egresosTotales, utilidadNeta, ticketPromedio, productoMasVendido } from '../domain/financial';
import {
  filtrarPorRango, rotacionInventario, ventasACsv, gastosACsv, rotacionACsv, type RangoFechas,
} from '../domain/reportes';

// Fecha local en formato YYYY-MM-DD (lo que usa <input type="date">)
const aInputFecha = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Descarga un CSV (con BOM para que Excel respete los acentos)
function descargarCsv(nombre: string, contenido: string) {
  const blob = new Blob(['﻿' + contenido], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

function Reportes() {
  const { ventas: todasLasVentas, gastos: todosLosGastos } = useAdmin();
  const { productos } = useCatalog();

  const [rango, setRango] = useState<RangoFechas>({});
  const ventas = useMemo(() => filtrarPorRango(todasLasVentas, rango), [todasLasVentas, rango]);
  const gastos = useMemo(() => filtrarPorRango(todosLosGastos, rango), [todosLosGastos, rango]);
  const rotacion = useMemo(() => rotacionInventario(ventas, productos), [ventas, productos]);

  const hoy = new Date();
  const periodoTexto = rango.desde || rango.hasta
    ? `${rango.desde ?? 'inicio'} a ${rango.hasta ?? 'hoy'}`
    : 'Todo el historial';
  const sufijoArchivo = aInputFecha(hoy);

  const ingresos = ingresosTotales(ventas);
  const egresos = egresosTotales(gastos);
  const utilidad = utilidadNeta(ventas, gastos);
  const totalTransacciones = ventas.length;
  const ticket = ticketPromedio(ventas);
  const [topProducto] = productoMasVendido(ventas);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-end">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-stone-800 font-serif">Análisis Financiero</h1>
          <p className="text-stone-500 text-sm">Estado de resultados de Artesanías Peninsulares</p>
        </div>
        <div className="sm:text-right print:hidden">
          <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Balance General</p>
          <p className={`text-2xl font-black ${utilidad >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {utilidad >= 0 ? '+' : ''}${utilidad.toLocaleString()}
          </p>
        </div>
      </header>

      {/* FILTRO DE PERIODO Y EXPORTACIÓN */}
      <div className="bg-white p-4 rounded-2xl border border-stone-100 flex flex-wrap items-end gap-3 print:hidden">
        <label className="text-[10px] font-bold uppercase text-stone-400">
          Desde
          <input
            type="date"
            value={rango.desde ?? ''}
            max={rango.hasta}
            onChange={e => setRango(r => ({ ...r, desde: e.target.value || undefined }))}
            className="block mt-1 p-2 bg-stone-50 rounded-lg text-sm text-stone-700 outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>
        <label className="text-[10px] font-bold uppercase text-stone-400">
          Hasta
          <input
            type="date"
            value={rango.hasta ?? ''}
            min={rango.desde}
            onChange={e => setRango(r => ({ ...r, hasta: e.target.value || undefined }))}
            className="block mt-1 p-2 bg-stone-50 rounded-lg text-sm text-stone-700 outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => setRango({ desde: aInputFecha(new Date(hoy.getFullYear(), hoy.getMonth(), 1)) })}
            className="px-3 py-2 rounded-lg bg-stone-100 text-xs font-bold text-stone-600 hover:bg-stone-200"
          >Este mes</button>
          <button
            onClick={() => setRango({ desde: aInputFecha(new Date(hoy.getTime() - 29 * 86400000)) })}
            className="px-3 py-2 rounded-lg bg-stone-100 text-xs font-bold text-stone-600 hover:bg-stone-200"
          >Últimos 30 días</button>
          <button
            onClick={() => setRango({})}
            className="px-3 py-2 rounded-lg bg-stone-100 text-xs font-bold text-stone-600 hover:bg-stone-200"
          >Todo</button>
        </div>
        <div className="flex gap-2 sm:ml-auto flex-wrap">
          <button
            onClick={() => descargarCsv(`ventas_${sufijoArchivo}.csv`, ventasACsv(ventas))}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-50 text-xs font-bold text-orange-700 hover:bg-orange-100"
          ><Download size={14} /> Ventas CSV</button>
          <button
            onClick={() => descargarCsv(`egresos_${sufijoArchivo}.csv`, gastosACsv(gastos))}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-50 text-xs font-bold text-orange-700 hover:bg-orange-100"
          ><Download size={14} /> Egresos CSV</button>
          <button
            onClick={() => descargarCsv(`rotacion_${sufijoArchivo}.csv`, rotacionACsv(rotacion))}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-50 text-xs font-bold text-orange-700 hover:bg-orange-100"
          ><Download size={14} /> Rotación CSV</button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 text-xs font-bold text-white hover:bg-stone-900"
          ><Printer size={14} /> Imprimir / PDF</button>
        </div>
      </div>
      <p className="text-xs text-stone-400 -mt-4">Periodo: <span className="font-bold text-stone-600">{periodoTexto}</span></p>

      {/* TARJETAS DE MÉTRICAS PRINCIPALES (KPIs) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* INGRESOS */}
        <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp size={80} />
          </div>
          <div className="bg-orange-100 w-10 h-10 rounded-xl flex items-center justify-center text-orange-600 mb-4">
            <DollarSign size={20} />
          </div>
          <p className="text-stone-500 text-xs font-bold uppercase tracking-wider">Ingresos (Ventas)</p>
          <h3 className="text-3xl font-black text-stone-800">${ingresos.toLocaleString()}</h3>
        </div>

        {/* EGRESOS */}
        <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity text-red-600">
            <ArrowDownCircle size={80} />
          </div>
          <div className="bg-red-50 w-10 h-10 rounded-xl flex items-center justify-center text-red-500 mb-4">
            <Wallet size={20} />
          </div>
          <p className="text-stone-500 text-xs font-bold uppercase tracking-wider">Egresos (Insumos)</p>
          <h3 className="text-3xl font-black text-stone-800">-${egresos.toLocaleString()}</h3>
        </div>

        {/* UTILIDAD NETA */}
        <div className={`p-6 rounded-3xl shadow-xl transition-all duration-500 ${utilidad >= 0 ? 'bg-stone-800 text-white shadow-stone-200' : 'bg-red-900 text-white shadow-red-200'}`}>
          <div className="bg-white/10 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
            <TrendingUp size={20} />
          </div>
          <p className="opacity-70 text-xs font-bold uppercase tracking-wider">Utilidad Neta Real</p>
          <h3 className="text-3xl font-black">${utilidad.toLocaleString()}</h3>
          <p className="text-[10px] mt-2 opacity-50 italic">
            {utilidad >= 0 ? '✓ El negocio es rentable' : '⚠ Revisar costos operativos'}
          </p>
        </div>
      </div>

      {/* MÉTRICAS SECUNDARIAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-stone-100 flex items-center gap-4">
          <div className="bg-stone-100 p-3 rounded-xl text-stone-600">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="text-stone-400 text-[10px] font-bold uppercase">Transacciones</p>
            <p className="font-bold text-stone-800">{totalTransacciones} Ventas</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-100 flex items-center gap-4">
          <div className="bg-stone-100 p-3 rounded-xl text-stone-600">
            <DollarSign size={20} />
          </div>
          <div>
            <p className="text-stone-400 text-[10px] font-bold uppercase">Ticket Promedio</p>
            <p className="font-bold text-stone-800">${ticket.toFixed(2)}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-100 flex items-center gap-4">
          <div className="bg-stone-100 p-3 rounded-xl text-stone-600">
            <PackageCheck size={20} />
          </div>
          <div className="overflow-hidden">
            <p className="text-stone-400 text-[10px] font-bold uppercase">Producto Estrella</p>
            <p className="font-bold text-stone-800 truncate">{topProducto}</p>
          </div>
        </div>
      </div>

      {/* TABLA DE HISTORIAL (VENTAS) */}
      <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-50 flex justify-between items-center">
          <h3 className="font-bold text-stone-800">Historial de Ingresos</h3>
          <span className="text-[10px] text-stone-400 font-mono tracking-tighter">TOTAL REGISTROS: {totalTransacciones}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase font-bold">
              <tr>
                <th className="px-6 py-4">Referencia</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Método</th>
                <th className="px-6 py-4 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {ventas.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-stone-400 italic">No hay ingresos registrados</td></tr>
              ) : (
                [...ventas].reverse().map(v => (
                  <tr key={v.id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono text-[10px] text-stone-500">{v.id}</td>
                    <td className="px-6 py-4 text-sm text-stone-600">{v.fecha}</td>
                    <td className="px-6 py-4">
                      <span className="text-[9px] bg-stone-100 px-2 py-1 rounded-full font-black uppercase text-stone-500">{v.metodoPago}</span>
                    </td>
                    <td className="px-6 py-4 text-right font-black text-green-600">${v.total}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTORIAL DE EGRESOS */}
      <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-50 flex justify-between items-center">
          <h3 className="font-bold text-stone-800">Historial de Egresos</h3>
          <span className="text-[10px] text-stone-400 font-mono tracking-tighter">TOTAL REGISTROS: {gastos.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase font-bold">
              <tr>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Concepto</th>
                <th className="px-6 py-4">Proveedor</th>
                <th className="px-6 py-4 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {gastos.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-stone-400 italic">No hay egresos en el periodo</td></tr>
              ) : (
                gastos.map(g => (
                  <tr key={g.id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-stone-600">{g.fecha}</td>
                    <td className="px-6 py-4 text-sm text-stone-700">{g.descripcion} <span className="text-stone-400">· {g.categoria}</span></td>
                    <td className="px-6 py-4 text-sm text-stone-500">{g.proveedor ?? '—'}</td>
                    <td className="px-6 py-4 text-right font-black text-red-600">-${g.monto.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ROTACIÓN DE INVENTARIO */}
      <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-50">
          <h3 className="font-bold text-stone-800">Rotación de Inventario</h3>
          <p className="text-[11px] text-stone-400 mt-1">
            Rotación = unidades vendidas en el periodo ÷ (vendidas + stock actual). Cercana a 100% = se agota rápido; 0% = sin movimiento.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase font-bold">
              <tr>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4 text-right">Vendidas</th>
                <th className="px-6 py-4 text-right">Stock</th>
                <th className="px-6 py-4 text-right">Rotación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {rotacion.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-stone-400 italic">Sin productos registrados</td></tr>
              ) : (
                rotacion.map(f => (
                  <tr key={f.nombre} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-stone-700">{f.nombre}</td>
                    <td className="px-6 py-4 text-right text-sm text-stone-600">{f.unidadesVendidas}</td>
                    <td className="px-6 py-4 text-right text-sm text-stone-600">{f.stock}</td>
                    <td className="px-6 py-4 text-right font-bold text-stone-800">{f.rotacion.toFixed(0)}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Reportes;

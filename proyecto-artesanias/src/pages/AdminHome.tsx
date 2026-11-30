import { Package, ShoppingBag, BarChart3, Users, type LucideIcon } from 'lucide-react';
import type { Page } from '../types/domain';

interface Props {
  onNavigate: (page: Page) => void;
}

const MODULOS: {
  page: Page;
  titulo: string;
  descripcion: string;
  Icono: LucideIcon;
  cardHover: string;
  iconoBg: string;
  iconoColor: string;
}[] = [
  {
    page: 'inventario',
    titulo: 'Inventario',
    descripcion: 'Gestiona productos, stock y precios',
    Icono: Package,
    cardHover: 'hover:border-orange-200',
    iconoBg: 'bg-orange-50 group-hover:bg-orange-100',
    iconoColor: 'text-orange-600',
  },
  {
    page: 'compras',
    titulo: 'Reabastecimiento',
    descripcion: 'Registro de gastos y proveedores',
    Icono: ShoppingBag,
    cardHover: 'hover:border-blue-200',
    iconoBg: 'bg-blue-50 group-hover:bg-blue-100',
    iconoColor: 'text-blue-600',
  },
  {
    page: 'reportes',
    titulo: 'Reportes',
    descripcion: 'Análisis de ventas e ingresos',
    Icono: BarChart3,
    cardHover: 'hover:border-green-200',
    iconoBg: 'bg-green-50 group-hover:bg-green-100',
    iconoColor: 'text-green-600',
  },
  {
    page: 'usuarios',
    titulo: 'Personal',
    descripcion: 'Administración de usuarios y roles',
    Icono: Users,
    cardHover: 'hover:border-purple-200',
    iconoBg: 'bg-purple-50 group-hover:bg-purple-100',
    iconoColor: 'text-purple-600',
  },
];

function AdminHome({ onNavigate }: Props) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <div className="mb-4">
          <h2 className="text-3xl font-bold text-stone-800 font-serif">Módulos</h2>
          <p className="text-stone-500 text-sm">Herramientas de administración de la tienda</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MODULOS.map(({ page, titulo, descripcion, Icono, cardHover, iconoBg, iconoColor }) => (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className={`bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md ${cardHover} transition-all text-left group`}
            >
              <div className={`${iconoBg} w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors`}>
                <Icono size={24} className={iconoColor} />
              </div>
              <h3 className="font-bold text-stone-800 text-lg">{titulo}</h3>
              <p className="text-stone-400 text-sm mt-1">{descripcion}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminHome;

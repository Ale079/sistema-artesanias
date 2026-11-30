import { useState, useRef, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useClickOutside } from '../application/useClickOutside';

interface OpcionDropdown {
  value: string;
  label: string;
}

interface Props {
  value: string;
  options: OpcionDropdown[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

const ALTO_ESTIMADO_OPCION = 42;

/** Desplegable personalizado con la misma estética que el resto de la app. */
function Dropdown({ value, options, onChange, ariaLabel, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const [abrirHaciaArriba, setAbrirHaciaArriba] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seleccion = options.find(o => o.value === value);

  useClickOutside(ref, useCallback(() => setOpen(false), []));

  const alAbrir = () => {
    const alturaPanel = Math.min(options.length * ALTO_ESTIMADO_OPCION + 12, 260);
    const rect = ref.current?.getBoundingClientRect();
    const espacioAbajo = rect ? window.innerHeight - rect.bottom : Infinity;
    const espacioArriba = rect ? rect.top : 0;
    setAbrirHaciaArriba(espacioAbajo < alturaPanel && espacioArriba > espacioAbajo);
    setOpen(o => !o);
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={alAbrir}
        className={`w-full flex items-center justify-between gap-2 bg-white border rounded-2xl px-4 py-3 text-sm font-bold text-stone-600 transition-all ${open ? 'border-orange-400 ring-2 ring-orange-100' : 'border-stone-200 hover:border-orange-300'}`}
      >
        <span className="truncate">{seleccion?.label ?? ''}</span>
        <ChevronDown size={18} className={`flex-shrink-0 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`absolute z-30 left-0 right-0 max-h-64 overflow-y-auto bg-white rounded-2xl shadow-2xl border border-stone-100 p-1.5 animate-in fade-in zoom-in-95 duration-150 ${abrirHaciaArriba ? 'bottom-full mb-2' : 'top-full mt-2'}`}
        >
          {options.map(o => {
            const sel = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => { onChange(o.value); setOpen(false); }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-colors ${sel ? 'bg-orange-50 text-orange-700' : 'text-stone-700 hover:bg-stone-50'}`}
              >
                <span className="truncate">{o.label}</span>
                {sel && <Check size={16} className="flex-shrink-0 text-orange-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Dropdown;

import { CheckCircle } from 'lucide-react';
import { useToast } from '../application/ToastContext';

function Toast() {
  const { toast } = useToast();
  if (!toast) return null;

  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[300] bg-stone-800 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-sm font-bold animate-in slide-in-from-bottom-4 fade-in duration-300 print:hidden"
    >
      <CheckCircle size={18} className="text-green-400" />
      {toast}
    </div>
  );
}

export default Toast;

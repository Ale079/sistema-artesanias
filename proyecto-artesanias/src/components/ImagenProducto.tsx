import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';

interface Props {
  src?: string;
  alt: string;
  iconSize?: number;
  iconClassName?: string;
}

/** Muestra la imagen del producto; si no hay o falla la carga, cae a un ícono. */
function ImagenProducto({ src, alt, iconSize = 48, iconClassName = 'text-stone-300' }: Props) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return <ShoppingBag size={iconSize} className={iconClassName} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      className="w-full h-full object-cover"
    />
  );
}

export default ImagenProducto;

import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}

export default Portal;

/** Le seul morceau de react-dom utilisé (src/components/ui/status-band.web.tsx). */
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react';
  export function createPortal(children: ReactNode, container: Element): ReactPortal;
}

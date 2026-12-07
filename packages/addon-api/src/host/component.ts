/**
 * Shared component shape for the host UI contract.
 * The running host serves the components. These types do not import Kassis.
 */
import type { ReactNode } from 'react';

export type { ReactNode };

export type HostComponent<P> = (props: P) => ReactNode;

export interface HostOpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
  modal?: boolean;
}

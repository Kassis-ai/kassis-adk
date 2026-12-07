/**
 * Atelier app registration and the chrome those apps render.
 */
import type { ComponentType, ReactNode } from 'react';

export type WorkspaceDensity = 'comfortable' | 'compact';

export interface WorkspaceCardProps {
  appKey: string;
  density: WorkspaceDensity;
  onHide?: () => void;
}

export interface WorkspaceAppRegistration {
  appKey: string;
  cards: Readonly<Record<string, ComponentType<WorkspaceCardProps>>>;
}

export interface RegisterWorkspaceApp {
  (registration: WorkspaceAppRegistration): () => void;
}

export interface GetWorkspaceAppRegistration {
  (appKey: string): WorkspaceAppRegistration | null;
}

export interface ResourceRef {
  type: string;
  id: string;
  sub?: { tab?: string; page?: number; anchor?: string };
}

export interface PinButtonProps {
  resourceRef: ResourceRef;
  appKey?: string;
  iconOnly?: boolean;
  variant?: 'ghost' | 'outline';
  className?: string;
}

export interface ShadowMarkProps {
  type: string;
  id: string;
}

export interface CardSelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: string;
  color?: string;
  examples?: string[];
}

export interface CardSelectProps {
  options?: CardSelectOption[];
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export interface BulkActionBarProps {
  selectedCount: number;
  className: string;
  children: ReactNode;
}

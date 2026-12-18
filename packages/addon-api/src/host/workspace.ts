import type { ComponentType, ReactNode } from 'react';

export interface BulkActionBarProps {
  selectedCount: number;
  className: string;
  children: ReactNode;
}

export type BulkActionBar = (input: BulkActionBarProps) => ReactNode | null;

export declare const BulkActionBar: BulkActionBar;

export interface CardSelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: string;
  color?: string;
  examples?: string[];
}

export interface CardSelectProps {
  disabled?: boolean;
  value?: string;
  options?: readonly CardSelectOption[];
  onChange: (value: string) => void;
}

export declare const CardSelect: (input: CardSelectProps) => ReactNode;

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

export type GetWorkspaceAppRegistration = (appKey: string) => WorkspaceAppRegistration | null;

export declare const getWorkspaceAppRegistration: GetWorkspaceAppRegistration;

export type RegisterWorkspaceApp = (registration: WorkspaceAppRegistration) => () => void;

export declare const registerWorkspaceApp: RegisterWorkspaceApp;

export interface PinButtonProps {
  pinned?: boolean;
  onToggle?: () => void;
  className?: string;
  label?: string;
}

export declare function PinButton(input: PinButtonProps): ReactNode | null;

export interface ShadowMarkProps {
  type: string;
  id: string;
}

export declare function ShadowMark(input: ShadowMarkProps): ReactNode | null;

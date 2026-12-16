/**
 * Studio page widgets, host collection sources and cross-widget filters (Kassis plan K3).
 * Served as `@kassis/host-sdk/studio`. Loose first: shapes name the fields addons read.
 */
import type { ComponentType, ReactNode } from 'react';

import type { HostComponent } from './component.js';
import type { PartyCollectionSource, PartyListQuery } from './slots.js';

export type HostContextNamespaceValues = Record<string, unknown>;

export interface HostContext {
  case?: HostContextNamespaceValues;
  investigation?: HostContextNamespaceValues;
  entities?: HostContextNamespaceValues;
  controlRoom?: HostContextNamespaceValues;
  deal?: HostContextNamespaceValues;
  extra?: HostContextNamespaceValues;
  blueprint?: HostContextNamespaceValues;
  selection?: HostContextNamespaceValues;
}

export interface HostContextProviderProps {
  value?: HostContext;
  caseData?: Record<string, unknown>;
  caseContext?: { case?: Record<string, unknown> };
  children: ReactNode;
}
export declare const HostContextProvider: HostComponent<HostContextProviderProps>;

export interface PageCardShellMetric {
  label: string;
  value: string | number;
  [key: string]: unknown;
}

export interface PageCardShellState {
  title: string;
  eyebrow?: string;
  description?: string;
  primaryMetric?: PageCardShellMetric;
  metrics?: PageCardShellMetric[];
  filterExplanation?: string;
  isFiltering?: boolean;
  isLoading?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  lastRefreshedAt?: string | Date;
  className?: string;
}

export interface PageCardShellActions {
  onRefresh?: () => void;
  toolbar?: ReactNode;
}

export interface PageCardShellProps {
  state: PageCardShellState;
  actions?: PageCardShellActions;
  children: ReactNode;
}
export declare const PageCardShell: HostComponent<PageCardShellProps>;

export type BuildPageCardShellState = (input: PageCardShellState) => PageCardShellState;
export declare const buildPageCardShellState: BuildPageCardShellState;
export type BuildPageCardShellActions = (actions: PageCardShellActions) => PageCardShellActions;
export declare const buildPageCardShellActions: BuildPageCardShellActions;

export interface PageWidgetDefinition {
  type: string;
  id?: string;
  name: string;
  category?: string;
  shorthand?: string;
  icon?: ComponentType<Record<string, unknown>>;
  component?: ComponentType<Record<string, unknown>>;
  propertiesComponent?: ComponentType<Record<string, unknown>>;
  description?: string;
  status?: string;
  defaultSize?: { width: number; height: number };
  defaultProps?: Record<string, unknown>;
  defaultConfig?: Record<string, unknown>;
  pageCard?: Record<string, unknown>;
}

export type CreatePageWidget = (
  input: Omit<PageWidgetDefinition, 'id' | 'status' | 'defaultConfig'> & { category: string }
) => PageWidgetDefinition;
export declare const createPageWidget: CreatePageWidget;

export type RegisterWidgetComponents = (
  map: Record<string, ComponentType<Record<string, unknown>>>
) => void;
export declare const registerWidgetComponents: RegisterWidgetComponents;

export type PageRefreshHandler = () => void | Promise<void>;
export type PageMetricsProvider = () => Record<string, unknown> | undefined;

export interface UsePageCardRegistrationOptions {
  cardId: string;
  onRefresh: PageRefreshHandler;
  metricsProvider: PageMetricsProvider;
}
export type UsePageCardRegistration = (options: UsePageCardRegistrationOptions) => void;
export declare const usePageCardRegistration: UsePageCardRegistration;

export interface PageRuntimeContextValue {
  readOnly: boolean;
  focusedCardId: string;
  setFocusedCardId: (id: string) => void;
  lastRefreshedAt: Date;
  refreshAll: () => Promise<void>;
  registerRefresh: (id: string, refresh: PageRefreshHandler) => void;
  unregisterRefresh: (id: string) => void;
  [key: string]: unknown;
}
export type UsePageRuntime = () => PageRuntimeContextValue;
export declare const usePageRuntime: UsePageRuntime;

export interface PageWidgetSelectionContextValue {
  selections: Record<string, unknown>;
  addSelection: (entityType: string, entityId: string | number, metadata?: Record<string, unknown>) => void;
  removeSelection: (entityType: string, entityId: string | number) => void;
  toggleSelection: (entityType: string, entityId: string | number, metadata?: Record<string, unknown>) => void;
  [key: string]: unknown;
}
export type UsePageWidgetSelection = () => PageWidgetSelectionContextValue;
export declare const usePageWidgetSelection: UsePageWidgetSelection;

export interface ListCollectionSource {
  loadLists: (opts?: { fetchLimit?: number }) => Promise<Record<string, unknown>[]>;
  updateList?: (id: string | number, data: { status: string }) => Promise<void>;
  deleteList?: (id: string | number) => Promise<void>;
}
export declare const getListCollectionSource: () => ListCollectionSource;
export declare const getPartyCollectionSource: () => PartyCollectionSource;
export type RegisterListCollectionSource = (source: ListCollectionSource) => () => void;
export declare const registerListCollectionSource: RegisterListCollectionSource;

export interface HostListCollection {
  lists: Record<string, unknown>[];
  isLoading: boolean;
  error: unknown;
  refetch: () => Promise<void>;
}
export declare const useHostListCollection: (opts?: { fetchLimit?: number }) => HostListCollection;

export interface HostPartyList {
  parties: Record<string, unknown>[];
  isLoading: boolean;
  error: unknown;
  loadParties: (next?: PartyListQuery) => Promise<void>;
}
export declare const useHostPartyList: (query?: PartyListQuery) => HostPartyList;

export interface HostStudioPageWidget {
  type: string;
  definition: Record<string, unknown> & { type: string; component: ComponentType<Record<string, unknown>> };
}
export type RegisterStudioPageWidget = (widget: HostStudioPageWidget) => () => void;
export declare const registerStudioPageWidget: RegisterStudioPageWidget;

export interface CrossWidgetFilter {
  isItemSelected: (entityType: string, entityId: string) => boolean;
  hasActiveFilters: () => boolean;
  clearSelections: (entityType?: string) => void;
  [key: string]: unknown;
}
export declare const useCrossWidgetFilter: () => CrossWidgetFilter;

export interface CollectionFilter {
  hasActiveFilters: boolean;
  isFiltering: boolean;
  filteredCount: number;
  errorMessage: string;
  emptyRelationMessage: string;
}
export interface ListCollectionFilter extends CollectionFilter {
  filterLists: (lists: Record<string, unknown>[]) => Record<string, unknown>[];
}
export interface PartyCollectionFilter extends CollectionFilter {
  filterParties: (parties: Record<string, unknown>[]) => Record<string, unknown>[];
}
export declare const useListCollectionFilter: () => ListCollectionFilter;
export declare const usePartyCollectionFilter: () => PartyCollectionFilter;

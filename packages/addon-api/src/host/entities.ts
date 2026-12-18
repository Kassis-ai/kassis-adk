import type { ReactNode } from 'react';

export type EntityId = string | number;

export interface EntityRecord {
  id?: EntityId;
  type?: string;
  name?: string;
  [key: string]: unknown;
}

export interface EntityApi {
  create: (data: Record<string, unknown>) => Promise<EntityRecord>;
  get: (id: EntityId) => Promise<EntityRecord>;
  list: (sort?: string, limit?: number, options?: Record<string, unknown>) => Promise<EntityRecord[]>;
  filter: (
    filterParams?: Record<string, unknown> | string,
    sort?: string,
    limit?: number
  ) => Promise<EntityRecord[]>;
  search: (query: string, limit?: number, types?: string[]) => Promise<EntityRecord[]>;
  update: (id: EntityId, data: Record<string, unknown>) => Promise<EntityRecord>;
  delete: (id: EntityId) => Promise<unknown>;
  bulkDelete: (ids: EntityId[]) => Promise<unknown>;
  bulkUpdateStatus: (ids: EntityId[], status: string) => Promise<unknown>;
  bulkUpdateRisk: (ids: EntityId[], riskScore: number) => Promise<unknown>;
}

export declare const Entity: EntityApi;

export interface EntityRegistry {
  list(params?: Record<string, unknown>): Promise<EntityRecord[]>;
  get(id: EntityId): Promise<EntityRecord>;
  create(data: Record<string, unknown>): Promise<EntityRecord>;
  update(id: EntityId, data: Record<string, unknown>): Promise<EntityRecord>;
  delete(id: EntityId): Promise<EntityRecord>;
  findDuplicates(params?: Record<string, unknown>): Promise<EntityRecord[]>;
}

export declare const EntityRegistry: EntityRegistry;

export interface PartyListPage {
  data: EntityRecord[];
  total: number;
  limit: number;
  offset: number;
  countsByType?: Record<string, number>;
}

export interface PartyApi {
  create: (data: Record<string, unknown>) => Promise<unknown>;
  get: (id: EntityId) => Promise<unknown>;
  listPage: (sort?: string, limit?: number, options?: Record<string, unknown>) => Promise<PartyListPage>;
  list: (sort?: string, limit?: number) => Promise<unknown>;
  update: (id: EntityId, data: Record<string, unknown>) => Promise<unknown>;
  merge(
    targetId: EntityId,
    input: { sourceId: string; fieldChoices?: Record<string, 'target' | 'source'> }
  ): Promise<unknown>;
  delete(id: EntityId): Promise<unknown>;
  search: (query: string, limit?: number) => Promise<unknown>;
  bulkDelete: (ids: EntityId[]) => Promise<unknown>;
  bulkUpdateStatus: (ids: EntityId[], status: string) => Promise<unknown>;
  bulkUpdateRisk: (ids: EntityId[], riskScore: number) => Promise<unknown>;
  getStats: () => Promise<unknown>;
}

export declare const Party: PartyApi;

export type NormalizeEntityType = (type: string) => string;

export declare const normalizeEntityType: NormalizeEntityType;

export interface EntityTypeOption {
  value: string;
  label: string;
}

export interface EntityTypeOptions {
  queryParams?: Record<string, unknown>;
  includeDrafts?: boolean;
  selectSorter?: (a: Record<string, unknown>, b: Record<string, unknown>) => number;
}

export interface UseEntityTypesResult {
  entityTypes: readonly Record<string, unknown>[];
  entityTypeMap: Record<string, unknown>;
  selectOptions: readonly EntityTypeOption[];
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
  hasDynamicTypes: boolean;
}

export type UseEntityTypes = (options?: EntityTypeOptions) => UseEntityTypesResult;

export declare const useEntityTypes: UseEntityTypes;

export interface UseEntityTemplatesResult {
  templates: readonly Record<string, unknown>[];
  getTemplate: (code: string) => Record<string, unknown> | null;
  isLoading: boolean;
  error: unknown;
}

export type UseEntityTemplates = (scope: string) => UseEntityTemplatesResult;

export declare const useEntityTemplates: UseEntityTemplates;

export interface FlagRecord {
  id: string;
  name?: string;
  color?: string;
}

export interface FlagBadgeProps {
  flag?: FlagRecord | null;
  className?: string;
}

export declare const FlagBadge: (input: FlagBadgeProps) => ReactNode | null;

export interface FlagFilterProps {
  flags?: readonly FlagRecord[];
  selected?: readonly string[];
  onChange?: (ids: readonly string[]) => void;
  className?: string;
}

export declare const FlagFilter: (input: FlagFilterProps) => ReactNode;

export interface FlagManagerProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: string;
  resourceId: string | number;
  resourceTitle?: string;
  onFlagsUpdated?: (flags: { id: string | number; notes?: string; reason_code?: string | null }[]) => void;
}

export declare const FlagManager: (input: FlagManagerProps) => ReactNode | null;

export interface EntityAuditTabProps {
  entityId?: string | number;
  className?: string;
}

export declare function EntityAuditTab(input: EntityAuditTabProps): ReactNode;

/** The signed-in user. Extra profile fields can be present. */
export interface HostUser {
  id: number;
  email: string;
  full_name: string | null;
  department: string | null;
  /** Jurisdiction books the user is licensed for, ISO 3166-1 alpha-2. */
  jurisdiction_codes?: string[];
  department_ids?: number[];
  permissions?: string[];
  [key: string]: unknown;
}

export interface UserApi {
  /** The signed-in user's profile, or `null` when the host returns none. */
  me(): Promise<HostUser | null>;
}

export declare const User: UserApi;

/** A watch list row from List Management. Field names vary by list source. */
export type WatchListRecord = Record<string, unknown>;

export interface WatchListApi {
  /** Watch lists the user can see. Resolves to an empty list when List Management is unavailable. */
  filter(filterParams?: Record<string, unknown>): Promise<WatchListRecord[]>;
}

export declare const WatchList: WatchListApi;

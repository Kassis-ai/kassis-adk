/**
 * Party, entity, and template reads, plus the flag widgets those screens render.
 * Party-type catalogs and the name-similarity cluster are not part of this contract.
 */
import type { MouseEvent } from 'react';

export type EntityId = string | number;

export type EntityRecord = Record<string, unknown>;

export interface EntityPage {
  data: EntityRecord[];
  total: number;
  limit: number;
  offset: number;
  countsByType?: Record<string, number>;
}

export interface EntityStats {
  total: number;
  [key: string]: number | string | boolean | null | undefined;
}

export interface PartyApi {
  create(data: Record<string, unknown>): Promise<EntityRecord | null>;
  get(id: EntityId): Promise<EntityRecord | null>;
  listPage(sort?: string, limit?: number, options?: Record<string, unknown>): Promise<EntityPage>;
  list(sort?: string, limit?: number, options?: Record<string, unknown>): Promise<EntityRecord[]>;
  update(id: EntityId, data: Record<string, unknown>): Promise<EntityRecord | null>;
  merge(
    targetId: EntityId,
    input: { sourceId: string; fieldChoices?: Record<string, 'target' | 'source'> }
  ): Promise<unknown>;
  delete(id: EntityId): Promise<unknown>;
  search(query: string, limit?: number, types?: string[]): Promise<EntityRecord[]>;
  bulkDelete(ids: EntityId[]): Promise<unknown>;
  bulkUpdateStatus(ids: EntityId[], status: string): Promise<unknown>;
  bulkUpdateRisk(ids: EntityId[], riskScore: number): Promise<unknown>;
  getStats(): Promise<EntityStats>;
}

export interface EntityApi {
  create(data: Record<string, unknown>): Promise<EntityRecord | null>;
  get(id: EntityId): Promise<EntityRecord | null>;
  list(sort?: string, limit?: number, options?: Record<string, unknown>): Promise<EntityRecord[]>;
  filter(
    filterParams?: Record<string, unknown> | string,
    sort?: string,
    limit?: number
  ): Promise<EntityRecord[]>;
  search(query: string, limit?: number, types?: string[]): Promise<EntityRecord[]>;
  update(id: EntityId, data: Record<string, unknown>): Promise<EntityRecord | null>;
  delete(id: EntityId): Promise<unknown>;
  bulkDelete(ids: EntityId[]): Promise<unknown>;
  bulkUpdateStatus(ids: EntityId[], status: string): Promise<unknown>;
  bulkUpdateRisk(ids: EntityId[], riskScore: number): Promise<unknown>;
}

export interface EntityRegistry {
  list(params?: Record<string, unknown>): Promise<EntityRecord[]>;
  get(id: EntityId): Promise<EntityRecord>;
  create(data: Record<string, unknown>): Promise<EntityRecord>;
  update(id: EntityId, data: Record<string, unknown>): Promise<EntityRecord>;
  delete(id: EntityId): Promise<EntityRecord>;
  findDuplicates(params?: Record<string, unknown>): Promise<EntityRecord[]>;
}

export interface EntityTemplate {
  code?: string;
  schema?: { properties?: Record<string, unknown> } | null;
}

export interface UseEntityTemplatesResult {
  templates: EntityTemplate[];
  getTemplate(code: string): EntityTemplate | null;
  isLoading: boolean;
  error: unknown;
}

export interface UseEntityTemplates {
  (scope: string): UseEntityTemplatesResult;
}

export interface EntityTypeRecord {
  id?: string | number;
  name: string;
  label: string;
  status?: string;
  governanceTags?: unknown[];
  schema?: Record<string, unknown>;
  source?: string;
}

export interface EntityTypeSelectOption {
  value: string;
  label: string;
}

export interface UseEntityTypesResult {
  entityTypes: EntityTypeRecord[];
  entityTypeMap: Record<string, EntityTypeRecord>;
  selectOptions: EntityTypeSelectOption[];
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch(): Promise<unknown>;
  hasDynamicTypes: boolean;
}

export interface UseEntityTypes {
  (options?: {
    queryParams?: Record<string, unknown>;
    includeDrafts?: boolean;
    selectSorter?: (left: Record<string, unknown>, right: Record<string, unknown>) => number;
  }): UseEntityTypesResult;
}

/** Remaps a stored entity-type key. It does not list the live types. */
export interface NormalizeEntityType {
  (type: string): string;
}

export interface EntityAuditTabProps {
  entityType: string;
  entityId: string | number;
}

export type FlagSize = 'xs' | 'sm' | 'md' | 'lg';

export interface FlagTypeDefinition {
  label: string;
  color: string;
  icon: string;
  description?: string;
}

export interface FlagRecord {
  id?: string | number;
  flag_types?: FlagTypeDefinition;
  flagTypes?: FlagTypeDefinition;
  label?: string;
  flagType?: string;
  type?: string;
  color?: string;
  icon?: string;
  description?: string;
  assigned_at?: string;
  assignedAt?: string;
  notes?: string;
  auto_assigned?: boolean;
  removed_at?: string;
  removedAt?: string;
}

export interface FlagBadgeProps {
  flags?: FlagRecord[];
  maxDisplay?: number;
  size?: FlagSize;
  showTooltip?: boolean;
  onFlagClick?: (flag: FlagRecord, event?: MouseEvent) => void;
  onMoreClick?: (event?: MouseEvent) => void;
  className?: string;
  iconOnly?: boolean;
}

export interface FlagFilterProps {
  selectedFlags: string[];
  onChange: (flags: string[]) => void;
  className?: string;
  label?: string;
  resourceType?: string;
}

export interface FlagManagerProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: string;
  resourceId: number | string | null | undefined;
  resourceTitle?: string;
  onFlagsUpdated?: (flags: unknown) => void;
}

/**
 * Slot ids, settings tabs, and the list and party sources addons register.
 */

export interface GetAddonApiBase {
  (addonId: string): string;
}

export interface GetApiErrorMessage {
  (error: unknown, fallback: string): string;
}

/** Stable slot ids the host publishes. Addons contribute implementations under these names. */
export interface HostSlots {
  readonly CASE_NETWORK_GRAPH: 'case.network-graph';
  readonly CASE_INFO_SECTIONS: 'case.info-sections';
  readonly ENTITY_VIEW_DIALOG: 'entity.view-dialog';
  readonly ENTITY_SELECTOR: 'entity.selector';
  readonly ENTITY_FORM: 'entity.form';
  readonly ENTITY_OWNERSHIP_TREE: 'entity.ownership-tree';
  readonly ENTITY_RELATIONSHIPS_LIST: 'entity.relationships-list';
  readonly ENTITY_OWNERSHIP_SUMMARY: 'entity.ownership-summary';
  readonly ENTITY_OWNERSHIP_BADGES: 'entity.ownership-badges';
  readonly ENTITY_RELATIONSHIP_FORM: 'entity.relationship-form';
  readonly DOCUMENT_AI_STATUS: 'document.ai-status';
  readonly DOCUMENT_ANALYSIS_MODAL: 'document.analysis-modal';
  readonly SETTINGS_PARTY_REVIEW: 'settings.tab:partyReview';
}

export interface HostCaseInfoSectionProps {
  caseId?: string | number;
  displayData?: Record<string, unknown>;
  editableCaseData?: Record<string, unknown>;
  caseData?: Record<string, unknown> | null;
  editMode?: boolean;
  handleInputChange?: (field: string, value: unknown) => void;
  custom_data?: Record<string, unknown>;
}

export interface HostContextNamespaceRegistration {
  namespace: string;
  label: string;
  conventionBindings?: Record<string, string>;
  attributeOptions?: Array<{ label: string; binding: string }>;
}

export interface RegisterHostContextNamespace {
  (registration: HostContextNamespaceRegistration): () => void;
}

export type HostListQueryFilters = Record<string, string | number | boolean | null | undefined>;

export type HostListId = string | number;

export interface HostListApi {
  getLists(filters?: HostListQueryFilters): Promise<unknown>;
  getListById(id: HostListId): Promise<unknown>;
  createList(data: Record<string, unknown>): Promise<unknown>;
  updateList(id: HostListId, data: Record<string, unknown>): Promise<unknown>;
  deleteList(id: HostListId): Promise<unknown>;
  getListStats(): Promise<unknown>;
  getListEntries(listId: HostListId, filters?: HostListQueryFilters): Promise<unknown>;
  addListEntry(listId: HostListId, data: Record<string, unknown>): Promise<unknown>;
  updateListEntry(
    listId: HostListId,
    entryId: HostListId,
    data: Record<string, unknown>
  ): Promise<unknown>;
  deleteListEntry(listId: HostListId, entryId: HostListId): Promise<unknown>;
  filterListEntries(filters?: HostListQueryFilters): Promise<unknown>;
  bulkAddEntries(entries: Array<Record<string, unknown>>): Promise<unknown>;
}

export interface RegisterHostListApi {
  (api: HostListApi): () => void;
}

export interface PartyListQuery {
  page?: number;
  pageSize?: number;
}

export interface PartyCollectionSource {
  loadParties(query?: PartyListQuery): Promise<Array<Record<string, unknown>>>;
  deleteParties?(ids: Array<string | number>): Promise<void>;
  updatePartyStatus?(ids: Array<string | number>): Promise<void>;
}

export interface RegisterPartyCollectionSource {
  (source: PartyCollectionSource): () => void;
}

export interface SettingsTabSlot {
  (id: string): string;
}

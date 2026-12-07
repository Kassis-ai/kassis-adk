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

export declare const HOST_SLOTS: HostSlots;

export type SettingsTabSlot = (id: string) => string;

export declare const settingsTabSlot: SettingsTabSlot;

export type GetAddonApiBase = (addonId: string) => string;

export declare const getAddonApiBase: GetAddonApiBase;

export type GetApiErrorMessage = (error: unknown, fallback: string) => string;

export declare const getApiErrorMessage: GetApiErrorMessage;

export interface HostCaseInfoSectionProps {
  caseId?: string | number;
  displayData?: Record<string, unknown>;
  editableCaseData?: Record<string, unknown>;
  caseData?: Record<string, unknown> | null;
  editMode?: boolean;
  handleInputChange?: (field: string, value: unknown) => void;
  custom_data?: Record<string, unknown>;
}

export interface HostContextAttributeOption {
  label: string;
  binding: string;
}

export interface HostContextNamespaceRegistration {
  namespace: string;
  label: string;
  conventionBindings?: Record<string, string>;
  attributeOptions?: readonly HostContextAttributeOption[];
}

export type RegisterHostContextNamespace = (
  registration: HostContextNamespaceRegistration
) => () => void;

export declare const registerHostContextNamespace: RegisterHostContextNamespace;

export type HostListQueryFilters = Record<string, string | number | boolean | null | undefined>;

export type HostListApiId = string | number;

export type HostListApiPayload = Record<string, unknown>;

export interface HostListApi {
  getLists: (filters?: HostListQueryFilters) => Promise<unknown>;
  getListById: (id: HostListApiId) => Promise<unknown>;
  createList: (data: HostListApiPayload) => Promise<unknown>;
  updateList: (id: HostListApiId, data: HostListApiPayload) => Promise<unknown>;
  deleteList: (id: HostListApiId) => Promise<unknown>;
  getListStats: () => Promise<unknown>;
  getListEntries: (listId: HostListApiId, filters?: HostListQueryFilters) => Promise<unknown>;
  addListEntry: (listId: HostListApiId, data: HostListApiPayload) => Promise<unknown>;
  updateListEntry: (
    listId: HostListApiId,
    entryId: HostListApiId,
    data: HostListApiPayload
  ) => Promise<unknown>;
  deleteListEntry: (listId: HostListApiId, entryId: HostListApiId) => Promise<unknown>;
  filterListEntries: (filters?: HostListQueryFilters) => Promise<unknown>;
  bulkAddEntries: (entries: readonly HostListApiPayload[]) => Promise<unknown>;
}

export type RegisterHostListApi = (api: HostListApi) => () => void;

export declare const registerHostListApi: RegisterHostListApi;

export interface PartyListQuery {
  page?: number;
  pageSize?: number;
}

export interface PartyCollectionSource {
  loadParties: (query?: PartyListQuery) => Promise<Record<string, unknown>[]>;
  deleteParties?: (ids: ReadonlyArray<string | number>) => Promise<void>;
  updatePartyStatus?: (ids: ReadonlyArray<string | number>) => Promise<void>;
}

export type RegisterPartyCollectionSource = (source: PartyCollectionSource) => () => void;

export declare const registerPartyCollectionSource: RegisterPartyCollectionSource;

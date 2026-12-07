/**
 * Case client, case tabs, and the mail hooks a case workspace uses.
 * The email client widget is not part of this contract.
 */
import type { ReactNode } from 'react';
export type CaseJsonValue =
  | string
  | number
  | boolean
  | null
  | CaseJsonValue[]
  | { [key: string]: CaseJsonValue };
export interface CaseInvestigationLink {
  investigation_id?: number;
}
export interface CaseActionRecord {
  id?: number | string;
  version?: number;
  title?: string;
  description?: string | null;
  status?: string;
  priority?: string;
  assigned_to?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  due_date?: string | Date | null;
  narrative?: string | null;
  risk_score?: number | null;
  notes?: CaseJsonValue[];
  discussion_messages?: CaseJsonValue[] | null;
  custom_data?: { [key: string]: CaseJsonValue };
  audit_log?: CaseJsonValue[];
  active_workflow_step_id?: string | number | null;
  assigned_department?: number | null;
  creator_department?: number | null;
  investigation_links?: CaseInvestigationLink[];
  created_at?: string;
  escalated?: boolean;
  allowedNextStatuses?: string[];
  lifecycleStatusLabels?: Record<string, string>;
  template_id?: number | string | null;
}
export interface CaseSummary {
  id: number;
  title: string;
  reference?: string | null;
  external_id?: string | null;
  version?: number;
  status_category?: string | null;
  assigned_group_id?: number | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  created_by: string | null;
  client_name: string | null;
  client_email: string | null;
  due_date: string | null;
  created_date: string;
  updated_date: string;
  risk_score: number | null;
  risk_level?: string | null;
  template_id: number | null;
  jurisdiction_code?: string | null;
  department?: string | null;
}
export interface CaseStats {
  total: number;
  all: number;
  byPriority?: Record<string, number>;
  risk?: { critical: number; high: number; medium: number; low: number };
  forecast?: Record<string, number>;
  [status: string]: number | Record<string, number> | undefined;
}
export interface CaseCreateInput {
  title: string;
  description?: string | null;
  status?: string;
  priority?: string;
  assigned_to?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  due_date?: string | null;
  template_id?: number | string | null;
  risk_score?: number | null;
  jurisdiction_code?: string;
  narrative?: string | null;
}
export type CaseUpdateInput = Partial<CaseCreateInput> & {
  version?: number;
  custom_data?: { [key: string]: CaseJsonValue };
};
export interface CaseListQuery {
  assigned_to?: string;
  priority?: string;
  risk_score_min?: number | string | null;
  risk_score_max?: number | string | null;
  [key: string]: string | number | null | undefined;
}
export interface CaseListPage {
  cases: CaseSummary[];
  totalCases: number;
}
export interface CaseFilterResult {
  items: CaseSummary[];
  total: number;
}
export interface CasePageResult {
  cases: CaseSummary[];
  total: number;
  totalPages: number;
  currentPage: number;
  statusCounts: Record<string, number>;
}
export interface CaseSearchParams {
  query?: string;
  filters?: { [key: string]: CaseJsonValue };
  page?: number;
  limit?: number;
  mode?: string;
  sort?: string;
}
export interface CaseApi {
  get(caseId: string | number): Promise<CaseActionRecord | null>;
  create(caseData: CaseCreateInput): Promise<CaseActionRecord>;
  update(caseId: string | number, data: CaseUpdateInput): Promise<CaseActionRecord>;
  delete(caseId: string | number): Promise<boolean>;
  filter(
    filterParams: Record<string, string | number | boolean | string[] | null | undefined>,
    sort: string,
    limit?: number
  ): Promise<CaseFilterResult>;
  getStats(
    filters?: Record<string, string | number | boolean | null | undefined>
  ): Promise<CaseStats>;
  listPage(sort?: string, limit?: number, page?: number): Promise<CaseListPage>;
  list(sort?: string, limit?: number): Promise<CaseSummary[]>;
  listAllForNavigation(sort?: string): Promise<CaseListPage>;
  getPaginated(filters?: Record<string, string>, page?: number, limit?: number): Promise<CasePageResult>;
  getAll(options?: string | CaseListQuery): Promise<CaseSummary[] | { cases?: CaseSummary[]; totalCases?: number; total?: number }>;
  search(params: CaseSearchParams): Promise<CaseSummary[] | { cases?: CaseSummary[]; data?: CaseSummary[] }>;
  getStatusCounts(): Promise<Record<string, number>>;
  bulkUpdate(caseIds: Array<string | number>, updates: CaseUpdateInput): Promise<unknown>;
  bulkDelete(caseIds: Array<string | number>): Promise<unknown>;
  restore(caseId: string | number, reason?: string): Promise<CaseActionRecord | undefined>;
  bulkTag(caseIds: Array<string | number>, tag: string): Promise<unknown>;
  bulkArchive(caseIds: Array<string | number>): Promise<unknown>;
  exportCsv(caseIds: Array<string | number>): Promise<string>;
}
export interface CaseAuditTabProps {
  caseId?: string | number;
}
export interface CaseChatMessage {
  id: string;
  content?: string;
  author_email?: string;
  author_name?: string;
  timestamp?: string;
}
export interface CaseChatUser {
  id?: string | number;
  email?: string;
  full_name?: string;
}
export interface CaseChatWidgetProps {
  caseData: {
    id: string | number;
    discussion_messages?: CaseChatMessage[] | null;
  };
  currentUser?: CaseChatUser | null;
  onUpdateCaseMessages: (messages: CaseChatMessage[]) => void;
  onClose?: () => void;
  isOpen?: boolean;
}
export interface CaseCommunicationTabProps {
  caseData?: Record<string, unknown>;
  currentUser?: Record<string, unknown>;
  handleEmailUpdate?: () => void;
  composeEmailTrigger?: string | number | boolean;
}
export interface CaseDocumentsTabProps {
  caseData?: { id?: string | number; custom_data?: { doc_requirements?: unknown[] } };
  onDocumentChange?: () => void;
  activeStepRequirements?: unknown[];
  activeStepId?: string | number | null;
}
export interface CaseInfoFieldRowProps {
  icon: ReactNode;
  label: ReactNode;
  children: ReactNode;
  labelClassName?: string;
  valueClassName?: string;
}
export interface CaseNoteRecord {
  id?: string | number;
  content?: string;
  author?: string;
  author_name?: string;
  timestamp?: string;
  created_at?: string;
}
export interface CaseNotesData {
  id?: string | number;
  notes?: CaseNoteRecord[];
}
export interface CaseNotesUser {
  email: string;
  full_name?: string;
  name?: string;
}
export interface CaseNotesTabProps {
  caseData: CaseNotesData | null;
  setCaseData: (updater: (prev: CaseNotesData | null) => CaseNotesData | null) => void;
  displayData: { notes?: CaseNoteRecord[] };
  currentUser: CaseNotesUser | null;
  onAddEvent?: () => void;
  refreshAuditTrail?: () => Promise<void> | void;
}
export interface UseEmailSyncOnMount {
  (
    ownerType: string,
    ownerId: string | number | undefined,
    options?: { enabled?: boolean }
  ): void;
}
export interface OwnerEmailQueryOptions {
  enabled?: boolean;
  limit?: number;
  offset?: number;
}
export interface OwnerEmailQuery {
  data: unknown;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  refetch(): Promise<unknown>;
}
export interface UseOwnerEmails {
  (
    ownerType: string,
    ownerId: string | number | undefined,
    options?: OwnerEmailQueryOptions
  ): OwnerEmailQuery;
}
export interface DiscussionMessage {
  id: string;
  content: string;
  author_email: string;
  author_name: string;
  timestamp: string;
  author_user_id?: string | number | null;
  visibility?: 'public' | 'internal';
  flagged?: boolean;
  resolved?: boolean;
  parentId?: string | null;
}
export interface DiscussionMessageDraft {
  content?: string;
  visibility?: 'public' | 'internal';
  attachment?: { name: string; url: string; size?: number };
  mentions?: Array<{ id: string | number; email: string; full_name?: string }>;
}
export interface DiscussionMessagePatch {
  content?: string;
  visibility?: 'public' | 'internal';
  flagged?: boolean;
  resolved?: boolean;
}
export interface DiscussionAdapter {
  list(resourceId: string | number): Promise<DiscussionMessage[]>;
  append(resourceId: string | number, payload: DiscussionMessageDraft): Promise<DiscussionMessage>;
  patch(
    resourceId: string | number,
    messageId: string,
    payload: DiscussionMessagePatch
  ): Promise<DiscussionMessage>;
  searchUsersForMention(
    query: string
  ): Promise<Array<{ id: string | number; email: string; full_name?: string }>>;
}
export interface RegisterCommunicationDiscussionAdapter {
  (ownerType: string, adapter: DiscussionAdapter): () => void;
}

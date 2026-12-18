import type { ReactNode } from 'react';

export type CaseJsonValue =
  | string
  | number
  | boolean
  | null
  | CaseJsonValue[]
  | { [key: string]: CaseJsonValue };

export interface CaseInvestigationLinkRef {
  investigation_id?: number;
}

export interface CaseWorkflowStepHistoryEntry {
  step_id?: string | number;
  step_name?: string;
  status?: string;
  assigned_to?: string;
  started_at?: string;
  due_date?: string | null;
  completed_at?: string | null;
  completed_by?: string | null;
  outcome?: string | null;
  notes?: string | null;
  metadata?: { [key: string]: CaseJsonValue };
}

export interface CaseDiscussionMessage {
  id: string;
  content: string;
  author_email: string;
  author_name: string;
  timestamp: string;
  attachment?: { name: string; url: string; size?: number };
  author_user_id?: string | number | null;
  visibility?: 'public' | 'internal';
  flagged?: boolean;
  resolved?: boolean;
  parentId?: string | null;
  mentions?: { id: string | number; email: string; full_name?: string }[];
}

export interface CaseActionRecord {
  id?: number | string;
  title?: string;
  status?: string;
  priority?: string;
  description?: string | null;
  narrative?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  assigned_to?: string | null;
  assigned_department?: number | null;
  creator_department?: number | null;
  due_date?: string | Date | null;
  created_at?: string;
  risk_score?: number | null;
  template_id?: number | string | null;
  escalated?: boolean;
  version?: number;
  active_workflow_step_id?: string | number | null;
  allowedNextStatuses?: string[];
  lifecycleStatusLabels?: Record<string, string>;
  audit_log?: CaseJsonValue[];
  notes?: CaseJsonValue[];
  discussion_messages?: CaseDiscussionMessage[] | null;
  custom_data?: { [key: string]: CaseJsonValue };
  investigation_links?: CaseInvestigationLinkRef[];
  workflow_step_history?: CaseWorkflowStepHistoryEntry[];
  metadata?: { restoredAt?: string; [key: string]: CaseJsonValue | undefined };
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
  notes?: CaseJsonValue[];
  custom_data?: Record<string, CaseJsonValue>;
  workflow_step_history?: CaseWorkflowStepHistoryEntry[];
  active_workflow_step_id?: string | number | null;
  linked_entities?: CaseJsonValue[];
  discussion_messages?: CaseDiscussionMessage[] | null;
  audit_log?: CaseJsonValue[];
  email_log?: CaseJsonValue[];
}

export interface CaseApi {
  get(caseId: string | number): Promise<CaseActionRecord | null>;
  create(caseData: CaseCreateInput): Promise<CaseActionRecord>;
  update(caseId: string | number, data: Record<string, unknown>): Promise<CaseActionRecord>;
  delete(caseId: string | number): Promise<boolean>;
  filter(
    filterParams: Record<string, string | number | boolean | string[] | null | undefined>,
    sort: string,
    limit?: number
  ): Promise<unknown>;
  getStats(filters?: Record<string, string | number | boolean | null | undefined>): Promise<unknown>;
  listPage(sort?: string, limit?: number, page?: number): Promise<unknown>;
  list(sort?: string, limit?: number): Promise<CaseActionRecord[]>;
  listAllForNavigation(sort?: string): Promise<unknown>;
  bulkUpdate(caseIds: (string | number)[], updates: Record<string, unknown>): Promise<unknown>;
  bulkDelete(caseIds: (string | number)[]): Promise<unknown>;
  restore(caseId: string | number, reason?: string): Promise<CaseActionRecord | undefined>;
  bulkTag(caseIds: (string | number)[], tag: string): Promise<unknown>;
  bulkArchive(caseIds: (string | number)[]): Promise<unknown>;
  exportCsv(caseIds: (string | number)[]): Promise<string>;
  getPaginated(filters?: Record<string, unknown>, page?: number, limit?: number): Promise<unknown>;
  getAll(options?: string | Record<string, unknown>): Promise<unknown>;
  search(input: Record<string, unknown>): Promise<unknown>;
  getStatusCounts(): Promise<Record<string, number>>;
}

export declare const Case: CaseApi;

export interface CaseAuditTabProps {
  caseId?: string | number;
}

export declare function CaseAuditTab(input: CaseAuditTabProps): ReactNode;

export interface CaseChatWidgetProps {
  caseData: { id: string | number; discussion_messages?: CaseDiscussionMessage[] | null };
  currentUser?: { id?: string | number; email?: string; full_name?: string; username?: string;
    user_role?: string; role?: string; profile_picture_url?: string; avatar_url?: string } | null;
  onUpdateCaseMessages: (messages: CaseDiscussionMessage[]) => void;
  onClose?: () => void;
  isOpen?: boolean;
}

export declare function CaseChatWidget(input: CaseChatWidgetProps): ReactNode;

export interface CaseCommunicationTabProps {
  caseId?: string | number;
  caseData?: Record<string, unknown> | null;
}

export declare function CaseCommunicationTab(input: CaseCommunicationTabProps): ReactNode;

export interface CaseDocumentsTabProps {
  caseData?: {
    id?: string | number;
    custom_data?: { doc_requirements?: unknown[] };
  };
  onDocumentChange?: () => void;
  activeStepRequirements?: unknown[];
  activeStepId?: string | number | null;
}

export declare function CaseDocumentsTab(input: CaseDocumentsTabProps): ReactNode;

export interface CaseInfoFieldRowProps {
  icon: ReactNode;
  label: ReactNode;
  children: ReactNode;
  labelClassName?: string;
  valueClassName?: string;
}

export declare function CaseInfoFieldRow(input: CaseInfoFieldRowProps): ReactNode;

export interface CaseNotesTabProps {
  caseId?: string | number;
  caseData?: Record<string, unknown> | null;
}

export declare function CaseNotesTab(input: CaseNotesTabProps): ReactNode;

export type EmailOwnerType = string;

export interface EmailQueryOptions {
  enabled?: boolean;
}

export interface UseOwnerEmailsResult {
  data: readonly { id?: string | number; subject?: string; from?: string; to?: string }[] | undefined;
  isError: boolean;
  refetch: () => Promise<unknown>;
  isLoading: boolean;
  error: Error | null;
}

export type UseOwnerEmails = (
  ownerType: EmailOwnerType,
  ownerId: string | number | undefined,
  options?: EmailQueryOptions
) => UseOwnerEmailsResult;

export declare const useOwnerEmails: UseOwnerEmails;

export type UseEmailSyncOnMount = (
  ownerType: EmailOwnerType,
  ownerId: string | number | undefined,
  options?: { enabled?: boolean }
) => void;

export declare const useEmailSyncOnMount: UseEmailSyncOnMount;

export interface DiscussionApiClient {
  list?: (ownerId: string | number) => Promise<unknown>;
  send?: (input: Record<string, unknown>) => Promise<unknown>;
}

export type RegisterCommunicationDiscussionAdapter = (
  ownerType: string,
  adapter: DiscussionApiClient
) => () => void;

export declare const registerCommunicationDiscussionAdapter: RegisterCommunicationDiscussionAdapter;

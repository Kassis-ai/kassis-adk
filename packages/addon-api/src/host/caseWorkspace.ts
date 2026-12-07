import type { ReactNode } from 'react';

export type CaseJsonValue =
  | string
  | number
  | boolean
  | null
  | CaseJsonValue[]
  | { [key: string]: CaseJsonValue };

export interface CaseInvestigationLinkRef {
  id?: string | number;
}

export interface CaseWorkflowStepHistoryEntry {
  id?: string | number;
  status?: string;
  at?: string;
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
  discussion_messages?: CaseJsonValue[] | null;
  custom_data?: { [key: string]: CaseJsonValue };
  investigation_links?: CaseInvestigationLinkRef[];
  workflow_step_history?: CaseWorkflowStepHistoryEntry[];
  metadata?: { restoredAt?: string; [key: string]: CaseJsonValue | undefined };
}

export interface CaseApi {
  get(caseId: string | number): Promise<CaseActionRecord | null>;
  create(caseData: Record<string, unknown>): Promise<CaseActionRecord>;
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
  caseId?: string | number;
  className?: string;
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
  label: string;
  value?: ReactNode;
  className?: string;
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
  emails: readonly Record<string, unknown>[];
  isLoading: boolean;
  error?: unknown;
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

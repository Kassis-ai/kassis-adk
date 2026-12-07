/**
 * Approval inbox and the status panel the reference addon renders.
 */

export type ApprovalJson =
  | string
  | number
  | boolean
  | null
  | ApprovalJson[]
  | { [key: string]: ApprovalJson };

export interface ApprovalDecisionRecord {
  id: string;
  step_no: number;
  decided_by: number | null;
  on_behalf_of: number | null;
  decision: string;
  comment: string | null;
  decided_at: string;
}

export interface ApprovalInboxItem {
  id: string;
  subject_type: string;
  subject_id: string;
  action: string;
  status: string;
  current_step: number;
  due_at: string | null;
  created_at: string;
  closed_at: string | null;
  decisions?: ApprovalDecisionRecord[];
  subject_snapshot?: ApprovalJson;
  proposed_change?: ApprovalJson;
  apply_status?: string | null;
  apply_error?: string | null;
}

export interface ApprovalEffectItem {
  requestId: string;
  subjectType: string;
  subjectId: string;
  action: string;
  status: string;
  applyStatus: string;
  applyError: string | null;
}

export interface ApprovalDecisionOutcome {
  requestId: string;
  status: string;
  currentStep: number;
  apply?: 'failed' | 'applied';
}

export type ApprovalDecisionChoice = 'approve' | 'reject';

export interface ApprovalInbox {
  waiting: ApprovalInboxItem[];
  requested: ApprovalInboxItem[];
  decided: ApprovalInboxItem[];
  isLoading: boolean;
  isError: boolean;
  operatorEffects: ApprovalEffectItem[];
  canRetryEffects: boolean;
  decide(
    requestId: string,
    decision: ApprovalDecisionChoice,
    comment?: string | null
  ): Promise<ApprovalDecisionOutcome>;
  retryEffect(requestId: string): Promise<void>;
}

export interface UseApprovalInbox {
  (): ApprovalInbox;
}

export interface ApprovalSubjectStatus {
  open: boolean;
  status: string | null;
  isLoading: boolean;
}

export interface UseApprovalStatusForSubject {
  (subjectType: string, subjectId: string): ApprovalSubjectStatus;
}

export interface ApprovalStatusPanelProps {
  subjectType: string;
  subjectId: string;
}

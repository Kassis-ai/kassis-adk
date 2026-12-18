import type { ReactNode } from 'react';

export interface ApprovalStatusPanelProps {
  subjectType: string;
  subjectId: string;
}

export type ApprovalStatusPanel = (input: ApprovalStatusPanelProps) => ReactNode | null;

export declare const ApprovalStatusPanel: ApprovalStatusPanel;

export interface ApprovalInboxItem {
  id: string;
  action: string;
  status: string;
  subject_type: string;
  subject_id: string;
  current_step: number;
  created_at: string;
  due_at: string | null;
  closed_at: string | null;
  apply_status?: string | null;
  apply_error?: string | null;
}

export interface ApprovalInbox {
  waiting: readonly ApprovalInboxItem[];
  requested: readonly ApprovalInboxItem[];
  decided: readonly ApprovalInboxItem[];
  isLoading: boolean;
  isError: boolean;
  canRetryEffects: boolean;
  operatorEffects: readonly {
    requestId: string;
    subjectType: string;
    subjectId: string;
    action: string;
    status: string;
    applyStatus: string;
    applyError: string | null;
  }[];
  decide: (requestId: string, decision: 'approve' | 'reject', comment?: string) => Promise<{
    requestId: string;
    status: string;
    currentStep: number;
    apply?: 'failed' | 'applied';
  }>;
  retryEffect: (requestId: string) => Promise<void>;
}

export type UseApprovalInbox = () => ApprovalInbox;

export declare const useApprovalInbox: UseApprovalInbox;

export interface ApprovalStatusForSubject {
  open: boolean;
  status: string | null;
  isLoading: boolean;
}

export type UseApprovalStatusForSubject = (
  subjectType: string,
  subjectId: string
) => ApprovalStatusForSubject;

export declare const useApprovalStatusForSubject: UseApprovalStatusForSubject;

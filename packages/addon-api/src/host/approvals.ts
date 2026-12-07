import type { ReactNode } from 'react';

export interface ApprovalStatusPanelProps {
  subjectType: string;
  subjectId: string;
}

export type ApprovalStatusPanel = (input: ApprovalStatusPanelProps) => ReactNode | null;

export declare const ApprovalStatusPanel: ApprovalStatusPanel;

export interface ApprovalInboxItem {
  id: string;
  action?: string;
  status?: string;
  subjectType?: string;
  subjectId?: string;
}

export interface ApprovalInbox {
  items: readonly ApprovalInboxItem[];
  isLoading: boolean;
  refetch?: () => Promise<unknown>;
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

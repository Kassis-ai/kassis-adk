import type { ReactNode } from 'react';

export interface ConfirmDialogOptions {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export type ConfirmDialog = (options?: ConfirmDialogOptions | string) => Promise<boolean>;

export declare const confirmDialog: ConfirmDialog;

export type Confirm = ConfirmDialog;

export declare const confirm: Confirm;

export type UseConfirm = () => ConfirmDialog;

export declare const useConfirm: UseConfirm;

export type UseConfirmContext = () => ConfirmDialog | null;

export declare const useConfirmContext: UseConfirmContext;

export interface PromptDialogInput {
  title?: string;
  description?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export type PromptDialog = (options?: PromptDialogInput) => Promise<string | null>;

export declare const promptDialog: PromptDialog;

export interface ToastInput {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

export interface ToastHandle {
  id: string;
  dismiss: () => void;
  update: (next: Partial<ToastInput>) => void;
}

export type Toast = (props: ToastInput) => ToastHandle;

export declare const toast: Toast;

export interface ToastState {
  toasts: readonly {
    id: string;
    open?: boolean;
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    variant?: 'default' | 'destructive';
    duration?: number;
    onOpenChange?: (open: boolean) => void;
  }[];
}

export interface UseToast extends ToastState {
  toast: Toast;
  dismiss: (toastId?: string) => void;
}

export declare const useToast: () => UseToast;

export type CopyToClipboard = (text: string) => Promise<boolean>;

export declare const copyToClipboard: CopyToClipboard;

export type DownloadBlob = (blob: Blob, filename: string) => void;

export declare const downloadBlob: DownloadBlob;

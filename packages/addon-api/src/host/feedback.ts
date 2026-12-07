/**
 * Confirm, toast, and clipboard helpers addon screens call beside the primitives.
 */
import type { ReactNode } from 'react';

export type ConfirmDialogVariant = 'default' | 'destructive' | 'warning';

export interface ConfirmDialogOptions {
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmDialogVariant;
}

export interface ConfirmDialog {
  (options?: ConfirmDialogOptions | string): Promise<boolean>;
}

export interface Confirm {
  (options: ConfirmDialogOptions | string): Promise<boolean>;
}

export interface ConfirmRequest {
  (options?: ConfirmDialogOptions | string): Promise<boolean>;
}

export interface UseConfirm {
  (): ConfirmRequest;
}

export interface UseConfirmContext {
  (): ConfirmRequest | null;
}

export interface PromptDialogOptions {
  title?: string;
  description?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  cancelText?: string;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  requiredMessage?: string;
  trim?: boolean;
  validate?: (value: string) => string | null | undefined;
}

export interface PromptDialog {
  (options?: PromptDialogOptions | string): Promise<string | null>;
}

export interface ToastOptions {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  variant?: 'default' | 'destructive';
  duration?: number;
}

export interface ToastHandle {
  id: string;
  dismiss(): void;
  update(next: Partial<ToastOptions>): void;
}

export interface Toast {
  (options: ToastOptions): ToastHandle;
}

export interface ToastState {
  toasts: ToastOptions[];
  toast: Toast;
  dismiss(toastId?: string): void;
}

export interface UseToast {
  (): ToastState;
}

export interface CopyToClipboard {
  (text: string): Promise<boolean>;
}

export interface DownloadBlob {
  (blob: Blob, filename: string): void;
}

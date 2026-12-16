/**
 * Document manager, preview, search and knowledge base calls (Kassis plan K7).
 * Served as `@kassis/host-sdk/documents`.
 */
import type { HostComponent } from './component.js';

export type DocumentJsonValue =
  | string
  | number
  | boolean
  | null
  | DocumentJsonValue[]
  | { [key: string]: DocumentJsonValue };

export type DocumentSearchRecord = Record<string, unknown>;

export interface PreviewDocument extends Record<string, unknown> {
  id?: string | number;
  document_name?: string;
  mime_type?: string;
  description?: string;
}

export interface DocumentOwnerContext {
  ownerType?: string;
  ownerId?: string | number;
  [key: string]: unknown;
}

export interface DocumentManagerProps {
  ownerContext?: DocumentOwnerContext;
  onDocumentChange?: () => void;
  requirements?: Record<string, unknown>[];
  requirementsTitle?: string;
  activeStepId?: string | number;
  readOnly?: boolean;
}
export declare const DocumentManager: HostComponent<DocumentManagerProps>;

export interface DocumentTagPickerProps {
  selectedTags?: (string | number)[];
  onChange: (tags: (string | number)[]) => void;
  className?: string;
}
export declare const DocumentTagPicker: HostComponent<DocumentTagPickerProps>;

export interface PreviewModalProps {
  documentId?: string | number;
  document?: PreviewDocument;
  isOpen?: boolean;
  onClose: () => void;
  initialPage?: number;
  findTerm?: string;
}
export declare const PreviewModal: HostComponent<PreviewModalProps>;

export interface DocumentSearchParams {
  query?: string;
  filters?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface UseDocumentSearchResult {
  results: DocumentSearchRecord[];
  isLoading: boolean;
  error: string | null;
  totalCount: number;
  hasMore: boolean;
  search: (params: DocumentSearchParams) => void;
  loadMore: () => void;
  searchAt: (nextOffset: number) => void;
  reset: () => void;
}
export type UseDocumentSearch = (options?: { limit?: number }) => UseDocumentSearchResult;
export declare const useDocumentSearch: UseDocumentSearch;

export type DocumentId = string | number;
export declare const analyzeDocument: (
  documentId: DocumentId,
  options?: Record<string, unknown>
) => Promise<unknown>;
export declare const askDocumentQuestion: (
  documentId: DocumentId,
  question: string
) => Promise<Record<string, unknown>>;

export interface KnowledgeBaseListResult {
  data?: Record<string, unknown>[];
  total?: number;
  [key: string]: unknown;
}
export declare const listEntries: (params?: Record<string, unknown>) => Promise<KnowledgeBaseListResult>;
export declare const createEntry: (payload: Record<string, unknown>) => Promise<unknown>;
export declare const deleteEntry: (id: string | number) => Promise<void>;
export declare const chatQuery: (payload: Record<string, unknown>) => Promise<unknown>;
export declare const listKbDocuments: (
  params?: Record<string, unknown>
) => Promise<KnowledgeBaseListResult>;
export declare const uploadKbDocument: (formData: FormData) => Promise<unknown>;
export declare const deleteKbDocument: (documentId: DocumentId) => Promise<void>;

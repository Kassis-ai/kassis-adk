/**
 * Document client and the annotation types document review uses.
 */

export interface DocumentRecord {
  id?: string | number;
  document_name?: string;
  document_type?: string;
  case_id?: string | number;
  file_url?: string;
  description?: string;
  status?: string;
  created_date?: string;
}

export interface DocumentCreateInput {
  case_id?: string | number;
  document_name?: string;
  document_type?: string;
  file_url?: string;
  description?: string;
  created_by_user_id?: string | number;
  created_date?: string;
}

export interface DocumentAnnotationBbox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DocumentAnnotationInput {
  action: 'add' | 'correct' | 'reject';
  kind: 'entity' | 'field';
  value: string;
  entity_type?: string | null;
  field_key?: string | null;
  label?: string | null;
  page?: number | null;
  bbox_normalized?: DocumentAnnotationBbox | null;
  context?: string | null;
  ai_target_key?: string | null;
  reason?: string | null;
}

export interface DocumentAnnotationRow {
  id: string;
  document_id?: number;
  kind: string;
  action: string;
  entity_type?: string | null;
  value: string;
  field_key?: string | null;
  label?: string | null;
  page?: number | null;
  bbox_normalized?: DocumentAnnotationBbox | null;
  context?: string | null;
  ai_target_key?: string | null;
  ai_original?: Record<string, unknown> | null;
  status: string;
  supersedes_id?: string | null;
  created_by?: number;
  created_at?: string;
  removed_by?: number | null;
  removed_at?: string | null;
  reason?: string | null;
}

export interface DocumentAnnotationAllowedKinds {
  kinds: string[];
  actions: string[];
  entity_types: string[];
  field_keys: string[];
}

export interface DocumentAnnotationList {
  annotations: DocumentAnnotationRow[];
  allowed_kinds: DocumentAnnotationAllowedKinds;
}

export interface DocumentQuery {
  [key: string]: string | number | boolean | null | undefined | Array<string | number | boolean>;
}

export interface DocumentApi {
  getByCase(caseId: string | number, params?: DocumentQuery): Promise<unknown>;
  getByCaseIncludingDeleted(caseId: string | number, params?: DocumentQuery): Promise<unknown>;
  getById(id: string | number): Promise<DocumentRecord | undefined>;
  create(documentData: DocumentCreateInput): Promise<DocumentRecord | undefined>;
  update(id: string | number, documentData: Record<string, unknown>): Promise<DocumentRecord | undefined>;
  delete(id: string | number, userId?: string | number): Promise<unknown>;
  getTimeline(id: string | number, params?: DocumentQuery): Promise<DocumentRecord[] | undefined>;
  addComment(id: string | number, comment: Record<string, unknown>): Promise<unknown>;
  getComments(id: string | number): Promise<unknown>;
  filter(params?: DocumentQuery): Promise<unknown>;
  list(sort?: string, limit?: number): Promise<DocumentRecord[]>;
  getStats(): Promise<unknown>;
  extractTextFromFile(file: File): Promise<string | null>;
  upload(input: DocumentCreateInput | FormData): Promise<unknown>;
  uploadBlob(formData: FormData): Promise<unknown>;
  getByOwner(
    ownerType: string,
    ownerId: string | number,
    params?: Record<string, string>
  ): Promise<unknown>;
  updateWithHoldNotice(
    id: string | number,
    updates: Record<string, unknown>
  ): Promise<DocumentRecord | undefined>;
  bulkUpdate(documentIds: Array<string | number>, updates: Record<string, unknown>): Promise<unknown>;
  getVerification(id: string | number): Promise<unknown>;
  addNote(id: string | number, content: string): Promise<DocumentRecord | undefined>;
  getAnnotations(id: string | number, history?: boolean): Promise<DocumentAnnotationList | undefined>;
  addAnnotation(
    id: string | number,
    payload: DocumentAnnotationInput
  ): Promise<{ annotation?: DocumentAnnotationRow } | undefined>;
  reviseAnnotation(
    id: string | number,
    annotationId: string,
    payload: Partial<DocumentAnnotationInput>
  ): Promise<{ annotation?: DocumentAnnotationRow } | undefined>;
  removeAnnotation(
    id: string | number,
    annotationId: string,
    reason?: string
  ): Promise<{ annotation?: DocumentAnnotationRow } | undefined>;
  listFieldReviews(id: string | number): Promise<unknown>;
  reviewField(
    id: string | number,
    payload: { annotation_id: string; decision: 'accept' | 'correct' | 'reject'; value?: string }
  ): Promise<unknown>;
}

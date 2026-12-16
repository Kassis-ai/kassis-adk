/**
 * Investigation wizard, case creation and AI operations (Kassis plan K8).
 * Served on `@kassis/host-sdk/caseWorkspace`.
 */
import type { HostComponent } from './component.js';
import type { CaseActionRecord } from './caseWorkspace.js';

export interface InvestigationWizardData {
  step1: Record<string, unknown>;
  step2: Record<string, unknown>;
  step3: Record<string, unknown>;
  step4: Record<string, unknown>;
  context?: { template?: Record<string, unknown> };
  metadata?: Record<string, unknown>;
}

export interface InvestigationWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: (result: InvestigationWizardData) => void | Promise<void>;
  initialCase?: Record<string, unknown>;
  initialStep1?: Record<string, unknown>;
  templateContext?: Record<string, unknown>;
  dialogTitle?: string;
  dialogDescription?: string;
}
export declare const InvestigationWizard: HostComponent<InvestigationWizardProps>;

export interface InvestigationWizardApi {
  create: (data: InvestigationWizardData, files?: File[]) => Promise<Record<string, unknown>>;
  searchCases: (query: string, filters?: Record<string, unknown>, page?: number, limit?: number) => Promise<unknown>;
  searchEntities: (query: string, filters?: Record<string, unknown>, page?: number, limit?: number) => Promise<unknown>;
  [key: string]: unknown;
}
export declare const investigationWizardAPI: InvestigationWizardApi;

/** Zoom, fit and replay controls over the investigation graph; extra replay props are optional. */
export interface InvestigationFloatingWidgetProps extends Record<string, unknown> {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onFitToScreen: () => void;
}
export declare const InvestigationFloatingWidget: HostComponent<InvestigationFloatingWidgetProps>;

export interface PanelPosition {
  x: number;
  y: number;
}
export interface PanelSize {
  width: number;
  height: number;
}
export declare const getSafeNotesPanelLayout: (
  position: Partial<PanelPosition>,
  size: Partial<PanelSize>,
  defaults: { position: PanelPosition; size: PanelSize },
  margin?: number
) => { position: PanelPosition; size: PanelSize };

export declare const toTitleCase: (value: string) => string;

export interface InvestigationNotifications {
  showSuccess: (title: string, message: string) => number;
  showError: (title: string, message: string) => number;
  dismissNotification: (id?: string | number) => void;
  clearAllNotifications: () => void;
  [key: string]: unknown;
}
export declare const useInvestigationNotifications: () => InvestigationNotifications;

export declare const UploadFile: (input: {
  file: File | Blob;
  [key: string]: unknown;
}) => Promise<{ file_url: unknown; file_id: unknown }>;

export declare const runAiOperation: (
  operationId: string,
  input: Record<string, unknown>,
  options?: { timeout: number }
) => Promise<Record<string, unknown>>;

export interface CaseAnnotationsApi {
  get: (caseId: string | number) => Promise<Record<string, unknown>>;
  addHighlight: (caseId: string | number, input: Record<string, unknown>) => Promise<unknown>;
  removeHighlight: (caseId: string | number, highlightId: string | number) => Promise<unknown>;
  addComment: (caseId: string | number, input: Record<string, unknown>) => Promise<unknown>;
  searchUsersForMention: (query: string) => Promise<unknown[]>;
  [key: string]: unknown;
}
export declare const CaseAnnotations: CaseAnnotationsApi;

export declare const createCaseFromInvestigation: (input: {
  caseFormData: Record<string, unknown>;
  graphData: Record<string, unknown>;
}) => Promise<CaseActionRecord & { documentUploadWarning?: string }>;

export declare const handleCaseCreationError: (
  err: unknown,
  toast: (props: { title: string; description: string; variant?: 'default' | 'destructive' }) => void
) => void;

export declare const resolveInheritedJurisdictionCode: (raw: unknown) => string;
export declare const sanitizeRiskScoreInput: (raw: string) => string;

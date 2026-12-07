/**
 * Changes-since-start comparison. The dropped diff modal is not part of this contract.
 */
import type { ReactElement } from 'react';

export type EchoComparisonStatus =
  | 'compared'
  | 'baseline_unavailable'
  | 'source_unavailable'
  | 'comparison_failed';

export interface EchoStartComparison {
  status: EchoComparisonStatus;
  baseline: { version: number; created_at: string | null } | null;
  currentData: Record<string, unknown> | null;
  diff: { summary: Record<string, unknown>; breakingChanges: string[] } | null;
}

export interface EchoDiffPreview {
  status?: EchoComparisonStatus;
  baseline?: { version: number; created_at: string | null } | null;
  currentData?: Record<string, unknown> | null;
  diff?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface EchoDiffTemplate {
  layout?: { widgets?: unknown[] };
  [key: string]: unknown;
}

export interface EchoDiffRendererProps {
  loading: boolean;
  diffData: EchoDiffPreview | null;
  template?: EchoDiffTemplate | null;
}

export interface EchoDiffRenderer {
  render(props: EchoDiffRendererProps): ReactElement;
  statusDescription(status: EchoComparisonStatus): string | null;
}

export interface RegisterEchoDiffRenderer {
  (resourceType: string, renderer: EchoDiffRenderer): () => void;
}

export interface BuildEchoTrackingResourceId {
  (contextId: string | number, subjectId: string | number): string;
}

export interface ChangesSinceStartEcho {
  (
    resourceType: string,
    resourceId: string | number,
    context?: Record<string, unknown>
  ): Promise<EchoStartComparison>;
}

export interface EchoTrackingStart {
  created: boolean;
  baseline: Record<string, unknown>;
}

export interface StartTrackingEcho {
  (
    resourceType: string,
    resourceId: string | number,
    context?: Record<string, unknown>
  ): Promise<EchoTrackingStart>;
}

export interface OpenEchoChangesParams {
  resourceType: string;
  resourceId: string | number;
  context?: Record<string, unknown>;
}

export interface EchoDiffController {
  showDiffModal: boolean;
  diffLoading: boolean;
  diffData: EchoDiffPreview | null;
  openChangesSinceStart(params: OpenEchoChangesParams): Promise<void>;
  openChangesSinceStartForCaseLink(caseLinkId: number | string): Promise<void>;
  openChangesSinceStartForEntity(entityId: string | number): Promise<void>;
  closeModal(): void;
  setShowDiffModal(open: boolean | ((current: boolean) => boolean)): void;
}

export interface UseEchoDiff {
  (options?: { investigationId?: number | string | null }): EchoDiffController;
}

import type { ReactElement } from 'react';

export type BuildEchoTrackingResourceId = (contextId: string | number, subjectId: string | number) => string;

export declare const buildEchoTrackingResourceId: BuildEchoTrackingResourceId;

export type EchoDiffComparisonStatus =
  | 'compared'
  | 'baseline_unavailable'
  | 'source_unavailable'
  | 'comparison_failed';

export interface EchoStartComparison {
  status: EchoDiffComparisonStatus;
  baseline: { version: number; created_at: string | null } | null;
  currentData: Record<string, unknown> | null;
  diff: { summary: Record<string, unknown>; breakingChanges: string[] } | null;
}

export type ChangesSinceStartEcho = (
  resourceType: string,
  resourceId: string | number,
  context?: Record<string, unknown>
) => Promise<EchoStartComparison>;

export declare const changesSinceStartEcho: ChangesSinceStartEcho;

export type StartTrackingEcho = (
  resourceType: string,
  resourceId: string | number,
  context?: Record<string, unknown>
) => Promise<{ created: boolean; baseline: Record<string, unknown> }>;

export declare const startTrackingEcho: StartTrackingEcho;

export interface EchoDiffPreview {
  status?: EchoDiffComparisonStatus;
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
  render: (props: EchoDiffRendererProps) => ReactElement;
  statusDescription: (status: EchoDiffComparisonStatus) => string | null;
}

export type RegisterEchoDiffRenderer = (resourceType: string, renderer: EchoDiffRenderer) => () => void;

export declare const registerEchoDiffRenderer: RegisterEchoDiffRenderer;

export interface OpenEchoChangesSinceStartParams {
  resourceType: string;
  resourceId: string | number;
  context?: Record<string, unknown>;
}

export interface UseEchoDiffResult {
  showDiffModal: boolean;
  diffLoading: boolean;
  diffData: EchoDiffPreview | null;
  openChangesSinceStart: (params: OpenEchoChangesSinceStartParams) => Promise<void>;
  openChangesSinceStartForCaseLink: (caseLinkId: number | string) => Promise<void>;
  openChangesSinceStartForEntity: (entityId: string | number) => Promise<void>;
  closeModal: () => void;
  setShowDiffModal: (open: boolean) => void;
}

export interface UseEchoDiffOptions {
  investigationId?: string | number;
}

export type UseEchoDiff = (input?: UseEchoDiffOptions) => UseEchoDiffResult;

export declare const useEchoDiff: UseEchoDiff;

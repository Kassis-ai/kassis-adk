/**
 * Risk read and display surface addon screens already call.
 */

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical' | 'sanctioned';

export interface RiskFactorItem {
  factorCode: string;
  label: string;
  category: string;
  score: number;
  weight: number;
  weightedContribution: number;
  confidence: number;
  status: string;
  providerId: string;
  computationMode: string;
  assessmentId: string;
  rawValue?: unknown;
  reason?: string | null;
}

export interface RiskSnapshotDetail {
  snapshotId: string;
  subjectType: string;
  subjectId: string;
  domain: string;
  tenantId: string;
  version: number;
  score: number;
  level: RiskLevel;
  effectiveAt: string;
  riskModelId: string;
  factorBreakdown: RiskFactorItem[];
  composition: Record<string, unknown>;
}

export interface RiskSnapshotQuery {
  subjectType: string;
  subjectId: string;
  domain?: string;
  tenantId?: string;
}

export interface LinkedRiskEntry {
  subjectType: string;
  subjectId: string;
  linkRole?: string | null;
  snapshot: RiskSnapshotDetail | null;
}

export interface LinkedRiskLandscape {
  anchor: { subjectType: string; subjectId: string };
  domain: string;
  asOf: string | null;
  linked: LinkedRiskEntry[];
}

export interface RiskFactorBreakdown {
  subjectType: string;
  subjectId: string;
  domain: string;
  snapshotId: string;
  version: number;
  factorBreakdown: RiskFactorItem[];
}

export interface RiskSnapshotBatchQuery {
  subjectType: string;
  subjectIds: string[];
  domain?: string;
  tenantId?: string;
}

export interface RiskApi {
  getSnapshot(query: RiskSnapshotQuery): Promise<RiskSnapshotDetail | null>;
  getHistory(query: RiskSnapshotQuery & { limit?: number }): Promise<RiskSnapshotDetail[]>;
  getFactorBreakdown(query: RiskSnapshotQuery): Promise<RiskFactorBreakdown | null>;
  getSnapshotsBatch(query: RiskSnapshotBatchQuery): Promise<RiskSnapshotDetail[]>;
  getLandscape(query: RiskSnapshotQuery & { asOf?: string }): Promise<LinkedRiskLandscape | null>;
}

export interface RiskSnapshotCurrentDetail {
  subjectType: string;
  subjectId: string;
  domain?: string;
  version?: number;
  score?: number;
  level?: string;
}

export interface DispatchRiskSnapshotCurrent {
  (detail: RiskSnapshotCurrentDetail): void;
}

export interface RiskSnapshotState {
  snapshot: RiskSnapshotDetail | null;
  history: RiskSnapshotDetail[];
  loading: boolean;
  error: string | null;
  refresh(): Promise<void>;
}

export interface UseRiskSnapshot {
  (query: RiskSnapshotQuery | null): RiskSnapshotState;
}

export interface RiskLandscapeQuery extends RiskSnapshotQuery {
  asOf?: string;
  refreshToken?: number;
}

export interface RiskLandscapeState {
  landscape: LinkedRiskLandscape | null;
  loading: boolean;
  error: string | null;
  refresh(): Promise<void>;
}

export interface UseRiskLandscape {
  (query: RiskLandscapeQuery | null): RiskLandscapeState;
}

export interface RiskPlatformFlags {
  entity: boolean;
  case: boolean;
  graph: boolean;
  completeness: boolean;
  quality: boolean;
  marketAbuse: boolean;
  investigation: boolean;
}

export interface UseRiskPlatformFlags {
  (): RiskPlatformFlags;
}

export interface EntityRiskGaugeProps {
  entityId?: string | null;
  localScore?: number;
  className?: string;
}

export interface GraphRiskBadgeProps {
  graphId?: string | null;
  fallbackScore?: number | null;
  reasons?: Array<{ text: string }>;
}

export interface IsRiskPlatformGraphEnabled {
  (): boolean;
}

export interface PlatformLevelBadgeClass {
  (level: RiskLevel | string | null | undefined): string;
}

export interface ResolveAmlDisplayScore {
  (
    snapshotScore: number | null | undefined,
    localScore: number | null | undefined,
    factorCount?: number
  ): number;
}

export interface ScoreToPlatformLevel {
  (score: number): RiskLevel;
}

import type { ReactNode } from 'react';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical' | 'sanctioned';

export interface FactorBreakdownItem {
  factorCode: string;
  label: string;
  category: string;
  score: number;
  weight: number;
  weightedContribution: number;
  rawValue?: unknown;
  confidence: number;
  status: string;
  providerId: string;
  computationMode: string;
  reason?: string | null;
  assessmentId: string;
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
  factorBreakdown: FactorBreakdownItem[];
  composition: Record<string, unknown>;
}

export interface RiskFactorBreakdownResponse {
  subjectType: string;
  subjectId: string;
  domain: string;
  snapshotId: string;
  version: number;
  factorBreakdown: FactorBreakdownItem[];
}

export interface RiskSnapshotQuery {
  subjectType: string;
  subjectId: string;
  domain?: string;
  tenantId?: string;
}

export interface LinkedRiskLandscapeEntry {
  subjectType: string;
  subjectId: string;
  linkRole?: string | null;
  snapshot: RiskSnapshotDetail | null;
}

export interface LinkedRiskLandscapeResponse {
  anchor: { subjectType: string; subjectId: string };
  domain: string;
  asOf: string | null;
  linked: LinkedRiskLandscapeEntry[];
}

export interface RiskApi {
  getSnapshot(query: RiskSnapshotQuery): Promise<RiskSnapshotDetail | null>;
  getHistory(query: RiskSnapshotQuery & { limit?: number }): Promise<RiskSnapshotDetail[]>;
  getFactorBreakdown(query: RiskSnapshotQuery): Promise<RiskFactorBreakdownResponse | null>;
  getSnapshotsBatch(query: {
    subjectType: string;
    subjectIds: string[];
    domain?: string;
    tenantId?: string;
  }): Promise<RiskSnapshotDetail[]>;
  getLandscape(query: RiskSnapshotQuery & { asOf?: string }): Promise<LinkedRiskLandscapeResponse | null>;
}

export declare const riskApi: RiskApi;

export interface RiskSnapshotCurrentDetail {
  subjectType: string;
  subjectId: string;
  snapshot?: RiskSnapshotDetail | null;
}

export type DispatchRiskSnapshotCurrent = (detail: RiskSnapshotCurrentDetail) => void;

export declare const dispatchRiskSnapshotCurrent: DispatchRiskSnapshotCurrent;

export interface UseRiskSnapshotResult {
  snapshot: RiskSnapshotDetail | null;
  history: RiskSnapshotDetail[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export type UseRiskSnapshot = (query: RiskSnapshotQuery | null) => UseRiskSnapshotResult;

export declare const useRiskSnapshot: UseRiskSnapshot;

export interface RiskLandscapeQuery extends RiskSnapshotQuery {
  asOf?: string;
}

export interface UseRiskLandscapeResult {
  landscape: LinkedRiskLandscapeResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export type UseRiskLandscape = (query: RiskLandscapeQuery | null) => UseRiskLandscapeResult;

export declare const useRiskLandscape: UseRiskLandscape;

export interface RiskPlatformFlags {
  entity: boolean;
  case: boolean;
  graph: boolean;
  completeness: boolean;
  quality: boolean;
  marketAbuse: boolean;
  investigation: boolean;
}

export type UseRiskPlatformFlags = () => RiskPlatformFlags;

export declare const useRiskPlatformFlags: UseRiskPlatformFlags;

export type IsRiskPlatformGraphEnabled = () => boolean;

export declare const isRiskPlatformGraphEnabled: IsRiskPlatformGraphEnabled;

export type ScoreToPlatformLevel = (score: number) => RiskLevel;

export declare const scoreToPlatformLevel: ScoreToPlatformLevel;

export type PlatformLevelBadgeClass = (level: RiskLevel | string | null | undefined) => string;

export declare const platformLevelBadgeClass: PlatformLevelBadgeClass;

export type ResolveAmlDisplayScore = (
  snapshotScore: number | null | undefined,
  localScore: number | null | undefined,
  factorCount?: number
) => number;

export declare const resolveAmlDisplayScore: ResolveAmlDisplayScore;

export interface EntityRiskGaugeProps {
  score?: number | null;
  level?: RiskLevel | string | null;
  className?: string;
}

export declare function EntityRiskGauge(input: EntityRiskGaugeProps): ReactNode;

export interface GraphRiskBadgeProps {
  graphId?: string | null;
  fallbackScore?: number | null;
  reasons?: Array<{ text: string }>;
}

export declare function GraphRiskBadge(input: GraphRiskBadgeProps): ReactNode;

export interface CertifyReport {
  readonly ok: true;
}

export function assertNoHostImports(source: string, label?: string): void;

export type AddonImportCode = 'KADK-201' | 'KADK-202' | 'KADK-203' | 'KADK-204' | 'KADK-205';

export interface AddonImportIssue {
  readonly code: AddonImportCode;
  readonly file: string;
  readonly line: number;
  readonly specifier: string;
  readonly message: string;
}

export function checkAddonImports(addonDir: string): AddonImportIssue[];

export type TierRefusalCode = 'KADK-219';

export interface TierRefusalIssue {
  readonly code: TierRefusalCode;
  readonly file: string;
  readonly line: number;
  readonly method: string;
  readonly message: string;
}

export function checkAddonTierRefusals(addonDir: string, tier: 1 | 2): TierRefusalIssue[];

export function assertEvidencePack(dir: string): CertifyReport;

export * from './types/recorded.js';
export * from './types/facades.js';
export * from './types/context.js';
export * from './types/contributions.js';

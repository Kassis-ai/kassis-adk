export type HostFetchHeaders = Readonly<Record<string, string>>;

export type HostFetchInit = {
  readonly method: string;
  readonly headers: HostFetchHeaders;
  readonly body?: string | null;
};

export type HostFetchResponse = {
  readonly status: number;
  text(): Promise<string>;
};

/** Stand-in for global fetch. Tests pass a fake; the default uses the host. */
export type HostFetch = (input: string, init: HostFetchInit) => Promise<HostFetchResponse>;

export type HostConformanceOptions = {
  readonly baseUrl: string;
  readonly token: string;
  /** When omitted, the harness uses global fetch. */
  readonly fetchImpl?: HostFetch;
  /**
   * Import-map names to resolve. When omitted, the harness reads
   * `@kassis/addon-sdk/browser-externals.json`.
   */
  readonly externals?: Readonly<Record<string, string>>;
};

export type HostCaseStatus = 'pass' | 'fail';

export type HostCaseResult = {
  readonly id: string;
  readonly status: HostCaseStatus;
  readonly reason: string;
};

export type HostConformanceResult = {
  readonly ok: boolean;
  /** 0 when every case passed, 1 when any case failed. */
  readonly exitCode: 0 | 1;
  readonly cases: readonly HostCaseResult[];
};

export function runHostConformance(
  options: HostConformanceOptions
): Promise<HostConformanceResult>;

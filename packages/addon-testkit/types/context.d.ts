/** The fake context, and the host conformance run. */
import type {
  AuditDetailInput,
  AuditPage,
  Disposable,
  HttpFetchResponse,
  JobRef,
  JobStatus,
  JsonObject,
  LlmResult,
  RecordedAudit,
  RecordedCoreCall,
  RecordedEvent,
  RecordedExtendCall,
  RecordedFlagsCall,
  RecordedHttpFetch,
  RecordedJob,
  RecordedLlmCall,
  RecordedNotifyCall,
  RecordedPromptsCall,
  RecordedRiskCall,
  RecordedRoutesCall,
  RecordedSecretRead,
  RecordedSettingsCall,
  TestPrincipal,
} from './recorded.js';
import type {
  CreateTestContextOptions,
  TestCapabilitiesFacade,
  TestCoreFacades,
  TestDataFacade,
  TestExtendFacade,
  TestFlagsFacade,
  TestLocksFacade,
  TestNotifyFacade,
  TestPromptsFacade,
  TestRiskFacade,
  TestSettingsFacade,
} from './facades.js';

export interface TestAddonContext {
  readonly addon: { readonly id: string; readonly version: string; readonly tier: 1 | 2 };
  readonly tenant: { readonly id: string };
  readonly logger: {
    debug(message: string, detail?: JsonObject): void;
    info(message: string, detail?: JsonObject): void;
    warn(message: string, detail?: JsonObject): void;
    error(message: string, detail?: JsonObject): void;
  };
  readonly config: Readonly<Record<string, unknown>>;
  readonly recorded: {
    readonly audit: RecordedAudit[];
    readonly events: RecordedEvent[];
    readonly jobs: RecordedJob[];
    readonly llm: RecordedLlmCall[];
    readonly secrets: RecordedSecretRead[];
    readonly http: RecordedHttpFetch[];
    readonly settings: RecordedSettingsCall[];
    readonly flags: RecordedFlagsCall[];
    readonly notify: RecordedNotifyCall[];
    readonly risk: RecordedRiskCall[];
    readonly core: RecordedCoreCall[];
    readonly prompts: RecordedPromptsCall[];
    readonly routes: RecordedRoutesCall[];
    readonly extend: RecordedExtendCall[];
  };
  readonly audit: {
    record(principal: TestPrincipal, action: string, detail: AuditDetailInput): Promise<void>;
    search(
      principal: TestPrincipal,
      query?: { readonly actions?: readonly string[] }
    ): Promise<AuditPage>;
  };
  readonly events: {
    publish(principal: TestPrincipal, name: string, payload: JsonObject): Promise<void>;
    subscribe(name: string): Disposable;
  };
  readonly jobs: {
    register(type: string): Disposable;
    enqueue(
      principal: TestPrincipal,
      type: string,
      data: JsonObject,
      options?: { readonly jobId?: string }
    ): Promise<JobRef>;
    schedule(type: string, cron: string, data?: JsonObject): Disposable;
    status(jobId: string): Promise<JobStatus | null>;
  };
  readonly llm: {
    invoke(
      principal: TestPrincipal,
      promptKey: string,
      variables: JsonObject,
      options?: JsonObject
    ): Promise<LlmResult>;
    estimateTokens(text: string): Promise<number>;
  };
  readonly secrets: {
    get(key: string): Promise<string | null>;
  };
  readonly http: {
    fetch(url: string): Promise<HttpFetchResponse>;
  };
  readonly routes: {
    mount(
      router: unknown,
      options?: { readonly permission?: string; readonly path?: string }
    ): Disposable;
    principalOf(request: object): TestPrincipal;
  };
  readonly settings: TestSettingsFacade;
  readonly flags: TestFlagsFacade;
  readonly notify: TestNotifyFacade;
  readonly risk: TestRiskFacade;
  readonly core: TestCoreFacades;
  readonly prompts: TestPromptsFacade;
  readonly capabilities: TestCapabilitiesFacade;
  readonly locks: TestLocksFacade;
  readonly extend: TestExtendFacade;
  readonly data: TestDataFacade;
  /** Service principal the host would build for this addon. */
  readonly principal: { readonly service: TestPrincipal };
  /** Tier 1 token bucket. Tier 2 RPC refuses `rateLimit` on the host. */
  readonly rateLimit: {
    consume(
      key: string,
      capacity: number,
      refillRate: number,
      requested?: number
    ): Promise<{ readonly allowed: boolean; readonly remaining: number }>;
  };
  /** Tier 1 SQL fragments. Tier 2 RPC refuses `sql` on the host. */
  readonly sql: {
    sql(strings: TemplateStringsArray, ...values: readonly unknown[]): {
      readonly strings: readonly string[];
      readonly values: readonly unknown[];
    };
    join(
      values: readonly { readonly strings: readonly string[]; readonly values: readonly unknown[] }[],
      separator?: { readonly strings: readonly string[]; readonly values: readonly unknown[] }
    ): { readonly strings: readonly string[]; readonly values: readonly unknown[] };
    readonly empty: { readonly strings: readonly string[]; readonly values: readonly unknown[] };
    raw(sql: string): { readonly strings: readonly string[]; readonly values: readonly unknown[] };
  };
  /** Tier 1 widget schema registration. Tier 2 RPC refuses `widgets` on the host. */
  readonly widgets: {
    register(schema: JsonObject): void;
  };
}

export function createTestContext(options?: CreateTestContextOptions): TestAddonContext;

export interface HostConformanceCase {
  readonly id: string;
  readonly status: 'ok' | 'fail';
  readonly detail: string;
}

export interface HostConformanceReport {
  readonly ok: boolean;
  readonly cases: readonly HostConformanceCase[];
}

export function runHostConformance(options: {
  readonly baseUrl: string;
  readonly token: string;
}): Promise<HostConformanceReport>;

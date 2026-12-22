/** What the fake context records, and the plain values it passes. */

export type JsonPrimitive = string | number | boolean | null;

export interface JsonObject {
  readonly [key: string]: JsonPrimitive | JsonObject | readonly JsonPrimitive[];
}

export interface TestPrincipal {
  readonly kind: 'user' | 'service';
  readonly userId: number | null;
  readonly email: string | null;
}

export interface AuditSubject {
  readonly type: string;
  readonly id: string;
}

export interface AuditDetailInput {
  readonly subject: AuditSubject;
  readonly outcome?: 'success' | 'failure';
  readonly metadata?: JsonObject;
}

export interface RecordedAudit {
  readonly principal: TestPrincipal;
  readonly action: string;
  readonly detail: AuditDetailInput;
  readonly occurredAt: string;
}

export interface RecordedEvent {
  readonly principal: TestPrincipal;
  readonly name: string;
  readonly payload: JsonObject;
  readonly publisher: string;
  readonly tenant: string;
  readonly correlationId: string;
  readonly occurredAt: string;
}

export interface RecordedEnqueue {
  readonly kind: 'enqueue';
  readonly id: string;
  readonly principal: TestPrincipal;
  readonly type: string;
  readonly data: JsonObject;
}

export interface RecordedSchedule {
  readonly kind: 'schedule';
  readonly type: string;
  readonly cron: string;
  readonly data: JsonObject;
}

export type RecordedJob = RecordedEnqueue | RecordedSchedule;

export interface LlmResult {
  readonly text: string;
  readonly json: null;
  readonly model: string;
  readonly provider: string;
  readonly usage: null;
  readonly prompt: { readonly key: string; readonly hash: null };
}

export interface RecordedLlmCall {
  readonly principal: TestPrincipal;
  readonly promptKey: string;
  readonly variables: JsonObject;
  readonly options: JsonObject | null;
  readonly result: LlmResult;
}

export interface RecordedSecretRead {
  readonly key: string;
}

export interface RecordedHttpFetch {
  readonly url: string;
}

export interface RecordedSettingsCall {
  readonly op: 'get' | 'search';
  readonly key?: string;
}

export interface RecordedFlagsCall {
  readonly op: 'ensure' | 'has' | 'list' | 'evaluateRules';
  readonly principal?: TestPrincipal;
  readonly input?: JsonObject;
  readonly target?: JsonObject;
  readonly flagType?: string;
  readonly event?: JsonObject;
}

export interface RecordedNotifyCall {
  readonly op: 'send' | 'registerType';
  readonly principal?: TestPrincipal;
  readonly notification?: JsonObject;
  readonly type?: string;
  readonly options?: JsonObject;
}

export interface RecordedRiskCall {
  readonly op: string;
  readonly principal?: TestPrincipal;
  readonly [key: string]: JsonPrimitive | JsonObject | TestPrincipal | undefined;
}

export interface RecordedCoreCall {
  readonly facade: string;
  readonly op: string;
  readonly principal?: TestPrincipal;
  readonly [key: string]: JsonPrimitive | JsonObject | TestPrincipal | undefined;
}

export interface RecordedPromptsCall {
  readonly op: 'registerPack';
  readonly pack: JsonObject;
}

export interface RecordedExtendCall {
  readonly method: string;
  readonly input: unknown;
}

export interface RecordedRoutesCall {
  readonly op: 'mount';
  readonly options: JsonObject | null;
}

export interface HttpFetchResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly statusText: string;
  readonly headers: Record<string, string>;
  json(): Promise<JsonObject>;
  text(): Promise<string>;
}

export interface AuditPage {
  readonly entries: readonly {
    readonly id: string;
    readonly action: string;
    readonly occurredAt: string;
    readonly actorUserId: number | null;
    readonly actorEmail: string | null;
    readonly subject: AuditSubject;
    readonly metadata: JsonObject | null;
  }[];
  readonly nextCursor: null;
}

export interface JobRef {
  readonly id: string;
}

export interface JobStatus {
  readonly id: string;
  readonly type: string;
  readonly state: 'waiting';
  readonly progress: null;
  readonly result: null;
  readonly failedReason: null;
}

export interface Disposable {
  dispose(): Promise<void>;
}

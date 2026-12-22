/** The fake facades of `createTestContext`. */
import type { Disposable, JsonObject, JsonPrimitive, TestPrincipal } from './recorded.js';

export interface TestCapabilitiesFacade {
  get(capability: string): Promise<unknown>;
  consume(capability: string): Promise<unknown>;
  /** Answers null, like a host where no provider offers the capability for a caller. */
  consumeFor(principal: unknown, capability: string): null;
  provide(capability: string, handler: unknown): Disposable;
  register(capability: string, handler: unknown): Disposable;
}

export interface TestLocksFacade {
  acquire(name: string): Promise<Disposable>;
}

export type TestExtendFacade = Record<string, (...args: readonly unknown[]) => Disposable>;

export interface TestDataFacade {
  read(
    table: string,
    options?: { readonly limit?: number }
  ): Promise<{ readonly rows: readonly unknown[] }>;
  query(sql: string, params?: readonly unknown[]): Promise<{ readonly rows: readonly unknown[] }>;
  execute(sql: string, params?: readonly unknown[]): Promise<{ readonly count: number }>;
  transaction(
    statements: readonly { readonly op: 'query' | 'execute'; readonly sql: string; readonly params?: readonly unknown[] }[]
  ): Promise<{ readonly results: readonly unknown[] }>;
  $queryRaw(
    query: TemplateStringsArray,
    ...values: readonly (string | number | boolean | null | Date)[]
  ): Promise<readonly unknown[]>;
  $executeRaw(
    query: TemplateStringsArray,
    ...values: readonly (string | number | boolean | null | Date)[]
  ): Promise<number>;
  $transaction<T>(work: (tx: TestDataFacade) => Promise<T>): Promise<T>;
}

export interface CreateTestContextOptions {
  readonly addonId?: string;
  readonly version?: string;
  readonly tier?: 1 | 2;
  readonly tenantId?: string;
  readonly config?: Readonly<Record<string, unknown>>;
  readonly manifest?: Readonly<Record<string, unknown>>;
  readonly manifestPath?: string;
}

export interface TestSettingsFacade {
  get(key: string): Promise<JsonPrimitive | JsonObject | null>;
  search(): Promise<{ readonly limitPerType: number }>;
}

export interface TestFlagsFacade {
  ensure(
    principal: TestPrincipal,
    input: {
      readonly ownerType: string;
      readonly ownerId: string | number;
      readonly flagType: string;
      readonly present: boolean;
      readonly autoAssigned?: boolean;
      readonly reason?: string;
      readonly metadata?: JsonObject;
    }
  ): Promise<{ readonly changed: boolean }>;
  has(
    principal: TestPrincipal,
    target: { readonly ownerType: string; readonly ownerId: string | number },
    flagType: string
  ): Promise<boolean>;
  list(
    principal: TestPrincipal,
    target: { readonly ownerType: string; readonly ownerId: string | number }
  ): Promise<
    readonly {
      readonly flagType: string;
      readonly autoAssigned: boolean;
      readonly assignedAt: string;
      readonly metadata: JsonObject | null;
    }[]
  >;
  evaluateRules(principal: TestPrincipal, event: JsonObject): Promise<void>;
}

export interface TestNotifyFacade {
  send(
    principal: TestPrincipal,
    notification: {
      readonly recipientUserId: number;
      readonly type: string;
      readonly title: string;
      readonly message: string;
      readonly priority?: 'low' | 'normal' | 'high';
      readonly link?: string;
      readonly payload?: JsonObject;
    }
  ): Promise<void>;
  registerType(
    type: string,
    options: { readonly category: string; readonly defaultChannels: readonly string[] }
  ): Disposable;
}

export interface TestRiskFacade {
  isLaneEnabled(lane: 'entity' | 'graph'): Promise<boolean>;
  submitAssessments(principal: TestPrincipal, submission: JsonObject): Promise<{
    readonly accepted: number;
    readonly snapshot: null;
  }>;
  submitScreeningFactors(principal: TestPrincipal, input: JsonObject): Promise<{
    readonly accepted: number;
    readonly snapshot: null;
  }>;
  submitProfileFactors(principal: TestPrincipal, input: JsonObject): Promise<{
    readonly accepted: number;
    readonly snapshot: null;
  }>;
  getSnapshot(
    principal: TestPrincipal,
    subject: JsonObject,
    domain?: string
  ): Promise<null>;
  evaluatePolicyRules(
    principal: TestPrincipal,
    input: JsonObject
  ): Promise<readonly JsonObject[]>;
}

export interface TestPromptsFacade {
  registerPack(pack: JsonObject): Disposable;
}

export interface TestCoreFacades {
  readonly cases: {
    get(principal: TestPrincipal, caseId: string): Promise<JsonObject | null>;
    create(
      principal: TestPrincipal,
      input: { readonly title: string; readonly fields?: JsonObject }
    ): Promise<JsonObject>;
    update(principal: TestPrincipal, caseId: string, changes: JsonObject): Promise<JsonObject>;
    attachEntity(principal: TestPrincipal, link: JsonObject): Promise<void>;
  };
  readonly approvals: {
    guard(principal: TestPrincipal, input: JsonObject): Promise<{ readonly status: 'allowed' }>;
    registerApplier(subjectType: string, applier: unknown): Disposable;
    applyRegistered(outcome: JsonObject): Promise<void>;
  };
  readonly parties: {
    findDuplicates(
      principal: TestPrincipal,
      candidate: JsonObject,
      options?: { readonly limit?: number }
    ): Promise<readonly JsonObject[]>;
    ensureRiskLaneSeeded(principal: TestPrincipal): Promise<void>;
  };
  readonly entities: {
    search(
      principal: TestPrincipal,
      query: { readonly text: string; readonly limit?: number }
    ): Promise<readonly JsonObject[]>;
    link(
      principal: TestPrincipal,
      input: JsonObject
    ): Promise<{ readonly entityId: string; readonly created: boolean }>;
  };
  readonly documents: {
    create(principal: TestPrincipal, input: JsonObject): Promise<JsonObject>;
    extractText(
      principal: TestPrincipal,
      source: JsonObject
    ): Promise<{ readonly text: string; readonly truncated: boolean }>;
    mapTags(
      principal: TestPrincipal,
      tags: readonly string[]
    ): Promise<readonly { readonly tag: string; readonly tagId: null }[]>;
    indexText(principal: TestPrincipal, input: JsonObject): Promise<void>;
  };
  readonly users: {
    get(principal: TestPrincipal, userId: number): Promise<JsonObject | null>;
    hasPermission(
      principal: TestPrincipal,
      userId: number,
      permission: string
    ): Promise<boolean>;
    listByPermission(principal: TestPrincipal, permission: string): Promise<readonly number[]>;
    getPreference(principal: TestPrincipal, key: string): Promise<JsonPrimitive | JsonObject | null>;
    setPreference(
      principal: TestPrincipal,
      key: string,
      value: JsonPrimitive | JsonObject
    ): Promise<{ readonly saved: true }>;
  };
  readonly communication: {
    send(principal: TestPrincipal, input: JsonObject): Promise<JsonObject>;
    list(principal: TestPrincipal, query: JsonObject): Promise<readonly JsonObject[]>;
    registerAccess(
      ownerType: string,
      canAccess: (principal: TestPrincipal, ownerId: string) => Promise<boolean>
    ): Disposable;
  };
}

/** Offline checks of the search agent contributions, and the outsider test. */

/** A caller as a host builds it. Structurally an `AddonCaller` of `@kassis/addon-sdk`. */
export interface TestCaller {
  readonly principal: {
    readonly kind: 'user' | 'service';
    readonly userId: number | null;
    readonly email: string | null;
  };
  readonly permissions: readonly string[];
  readonly departmentIds: readonly number[];
  readonly jurisdictionCodes: readonly string[];
  readonly clearance: string | null;
}

/** A signed-in user (id 7) with no permission and no scope, unless overridden. */
export function testCaller(overrides?: Partial<TestCaller>): TestCaller;

/** The addon's own service principal as a caller: no person asked. */
export function testServiceCaller(): TestCaller;

/** `ok` is false when `issues` is not empty. Issues never quote record text. */
export interface ContributionExercise {
  readonly ok: boolean;
  readonly issues: readonly string[];
}

/**
 * Checks an outcome counts registration and calls `count` three times: without a caller and
 * with a service caller (both must be refused), then as `caller`.
 */
export function exerciseOutcomeCounts(
  contribution: object,
  input?: { readonly caller?: TestCaller; readonly query?: Readonly<Record<string, unknown>> }
): Promise<ContributionExercise & { readonly result: unknown }>;

/**
 * Shape problems of one answer of an index text `read`. An empty list means it is valid. With
 * `askedIds`, a record whose id was not asked for is a problem: a host refuses it.
 */
export function indexRecordTextIssues(
  record: unknown,
  resourceType: string,
  askedIds?: readonly string[]
): string[];

/**
 * Checks a change operation. `preview` and `apply` must refuse a missing caller and a service
 * caller. Only `preview` runs as a user, so nothing is written. The preview must be `ready`
 * and answer what was asked: the same operation, the same target, only fields listed in
 * `fields`, and for an update at least one old and new value. Pass a `caller` who may make
 * the change: a preview that refuses the caller is an issue, because nothing was checked.
 */
export function exerciseChangeOperation(
  definition: object,
  input?: {
    readonly target?: { readonly resourceType: string; readonly id: string } | null;
    readonly args?: Readonly<Record<string, unknown>>;
    readonly caller?: TestCaller;
  }
): Promise<ContributionExercise & { readonly preview: unknown }>;

/** One change of a batch under test. `ref` defaults to `c1`, `c2`, ... in order. */
export interface BatchChangeInput {
  readonly operation: string;
  readonly args?: Readonly<Record<string, unknown>>;
  readonly ref?: string;
}

/**
 * Checks the batch form of operations of one addon. Every operation must carry the same
 * `batch` object. Each change is previewed in order as `caller`, with the earlier changes as
 * context, and every preview must be ready, answer what was asked and return one target
 * version. A local reference `{ $changeRef }` must name an earlier change that creates a
 * record. `applyAll` must refuse a missing caller and a service caller, and it gets the
 * previewed changes, as a host sends them.
 *
 * With `apply: true` the helper writes, so use test data, and it needs `snapshot` and `shows`
 * to see that data. It calls `applyAll` with a target version that moved (expects `conflict`
 * and no write), as a person without access (expects a refusal and no write), for real (every
 * change reported as applied must be shown, and a batch that is held or rolled back must
 * write nothing), and again with the same confirmation (expects the present state and no
 * write: `already_applied` after an apply, the same held request while an approval waits). With `expectRollback`, for a batch with a change that cannot be made, the real
 * apply must commit and write nothing. `checked` names the calls that ran. It proves no more
 * than that.
 */
export function exerciseChangeBatch(
  operations: readonly object[],
  input: {
    readonly target: { readonly resourceType: string; readonly id: string };
    readonly changes: readonly BatchChangeInput[];
    readonly caller?: TestCaller;
    readonly apply?: boolean;
    /** With `apply: true`: the state of the target, read from the test data. */
    readonly snapshot?: () => unknown;
    /** With `apply: true`: whether `state` shows the change with that local name. */
    readonly shows?: (ref: string, state: unknown) => boolean | Promise<boolean>;
    /** A person the record's access rule refuses. Default: another user with no permission. */
    readonly outsider?: TestCaller;
    /** Leaves the call as a person without access out. The reason is required. */
    readonly skipOutsider?: string;
    /** The batch has a change that cannot be made: the real apply must commit and write nothing. */
    readonly expectRollback?: boolean;
  }
): Promise<
  ContributionExercise & {
    readonly previews: readonly unknown[];
    readonly result: unknown;
    readonly checked: readonly BatchApplyCheck[];
  }
>;

/** A call `exerciseChangeBatch` made with `apply: true`. */
export type BatchApplyCheck =
  | 'moved_version'
  | 'outsider'
  | 'apply'
  | 'held'
  | 'rollback'
  | 'second_apply';

/**
 * Checks an analytics contributor that filters by viewer: `viewerScoped` is true, a pull
 * without a signed-in viewer is refused, and a pull as `viewer` returns rows.
 */
export function exerciseViewerAnalytics(
  contributor: object,
  input?: { readonly viewer?: TestCaller }
): Promise<ContributionExercise & { readonly rows: Readonly<Record<string, unknown>> }>;

/** Every way a record can reach a person: the handler names `exerciseOutsiders` knows. */
export const OUTSIDER_HANDLERS: readonly [
  'open',
  'search',
  'preview',
  'related',
  'outcomeCounts',
  'changePreview',
  'changeApply',
  'changeApplyAll',
  'analytics',
  'capability',
];

/**
 * Calls one handler or route of the addon for one known record as `caller`, and returns what
 * the caller got: the answer, or for a route `{ status, body }`. The whole answer is read. A
 * throw, a 401, 403 or 404 `status` and an error envelope are refusals, and a refusal may
 * carry a code, a message and what names the request, as plain values only. `null`, an empty list and zero counts mean "got nothing".
 * A count, a facet or paging that is not zero is an answer.
 */
export type OutsiderHandler = (caller: TestCaller) => unknown;

/** How the record type is reached in the addon's own test, and who may open the test record. */
export interface OutsiderSubject {
  /** A caller who may open the test record. */
  readonly insider: TestCaller;
  /** The first outsider. Default: a signed-in user with no permission and no scope. */
  readonly outsider?: TestCaller;
  /**
   * The second outsider: holds what opens the type, and may not open this record. Default: a
   * signed-in user with every `viewPermissions` entry of the type and no scope. Give your own
   * when the record's rule needs more to tell the two apart, or when the type lists no view
   * permission.
   */
  readonly permissionOutsider?: TestCaller;
  /**
   * Why the second outsider is left out: only when everyone who holds the view permission
   * may open every record of the type. A blank reason is an issue.
   */
  readonly skipPermissionOutsider?: string;
  /** Names from `OUTSIDER_HANDLERS`, or any other name for a further route of the type. */
  readonly handlers: Readonly<Record<string, OutsiderHandler>>;
  /**
   * Why a required handler is left out. `open` is always required, `search` and `preview` when
   * the manifest gives the type that ability.
   */
  readonly skip?: Readonly<Record<string, string>>;
  /**
   * True when the answer tells of the test record. It is asked about every answer, a refusal
   * body and a thrown error (`{ thrown }`) included. When given, it alone decides whether an
   * answer that is not a refusal counts, so it must also see a count or a facet.
   */
  readonly sees?: (answer: unknown, handler: string) => boolean;
}

/**
 * `leaky`: a refusal that carries more than a code, a message and what names the request. `broken`: a server error or
 * a program error, which proves nothing.
 */
export type OutsiderOutcome = 'refused' | 'leaky' | 'nothing' | 'answered' | 'broken';

export interface OutsiderCheck {
  readonly type: string;
  readonly handler: string;
  readonly outsider: OutsiderOutcome;
  readonly permissionOutsider: OutsiderOutcome | 'skipped';
  readonly insider: OutsiderOutcome;
}

/**
 * Runs every given handler of every record type of the manifest as two outsiders and then as
 * an insider. Each outsider must be refused or get nothing. The insider must get the record.
 * A declared type without an entry in `records` is an issue.
 */
export function exerciseOutsiders(input: {
  readonly manifest: unknown;
  readonly records: Readonly<Record<string, OutsiderSubject>>;
}): Promise<ContributionExercise & { readonly checked: readonly OutsiderCheck[] }>;

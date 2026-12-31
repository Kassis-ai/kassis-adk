/**
 * Shared fail-closed approval guard helper for addon write paths.
 *
 * Pure TypeScript / ESM with zero Express, Node, or host-internal imports.
 * Addons supply their engine lookup and error factories; this helper validates
 * the actor id, fails closed when the engine is missing or returns anything
 * other than `'allowed'` or a valid `'held'` response, and formats HTTP 202
 * hold notices consistently.
 */

/** Locale key the UI shows when the approval engine cannot answer (HTTP 503). */
export const APPROVAL_UNAVAILABLE_KEY = 'approvalHold.engineUnavailable';

/** Default fail-closed message when the approval engine cannot answer. */
export const APPROVAL_UNAVAILABLE_MESSAGE =
  'Approvals are not available right now, so nothing was changed. Try again in a few minutes.';

/** Standard HTTP 202 body returned when an action is held for approval. */
export interface ApprovalHoldNotice<
  TSubject extends string = string,
  TAction extends string = string,
> {
  readonly success: true;
  readonly pendingApproval: true;
  readonly approvalRequestId: string;
  readonly subjectType: TSubject;
  readonly action: TAction;
  readonly messageKey: `holdNotice.${TSubject}.${TAction}`;
}

/** Pending hold descriptor returned by {@link ApprovalGuardClient.askApproval}. */
export interface ApprovalHoldResult<
  TSubject extends string = string,
  TAction extends string = string,
> {
  readonly pendingApproval: true;
  readonly approvalRequestId: string;
  readonly status: 'pending';
  readonly subjectType: TSubject;
  readonly action: TAction;
}

/** Actor descriptor passed to the underlying approval engine. */
export interface ApprovalGuardActor {
  readonly userId: number;
  readonly email: string;
}

/** Structural contract for a host approval engine service. */
export interface ApprovalGuardEngineLike {
  guard(input: {
    subjectType: string;
    subjectId: string;
    action: string;
    proposedChange?: Record<string, unknown> | null;
    actor: ApprovalGuardActor;
  }): Promise<{ readonly status?: unknown; readonly requestId?: unknown } | null | undefined>;
}

/**
 * Input passed to {@link ApprovalGuardClient.askApproval}.
 * Distinct from the facade-level `ApprovalGuardInput` in `coreFacades.ts`,
 * which takes an `AddonPrincipal` separately.
 */
export interface ApprovalGuardClientInput<
  TSubject extends string = string,
  TAction extends string = string,
> {
  readonly subjectType: TSubject;
  readonly subjectId: string | number;
  readonly action: TAction;
  readonly userId: unknown;
  readonly actorId?: number;
  readonly actorEmail?: string;
  readonly proposedChange?: Record<string, unknown> | null;
}

/** Configuration for {@link createApprovalGuardClient}. */
export interface ApprovalGuardClientOptions {
  readonly getEngine: () => ApprovalGuardEngineLike | null;
  readonly createUnavailableError: (
    message: string,
    messageKey: string,
    subjectType: string
  ) => unknown;
  readonly createBadActorError: (message: string) => unknown;
  /**
   * When true, requires `typeof userId === 'number' && Number.isInteger(userId) && userId > 0`.
   * When false or omitted, numeric strings are coerced via `Number()` while still rejecting
   * empty strings, booleans, NaN, Infinity, non-integers, zero, and negative numbers.
   */
  readonly strictUserId?: boolean;
  /** Optional observer invoked whenever the approval engine is missing or fails closed. */
  readonly onUnavailable?: (subjectType: string) => void;
}

/** Guard client returned by {@link createApprovalGuardClient}. */
export interface ApprovalGuardClient<
  TSubject extends string = string,
  TAction extends string = string,
> {
  askApproval(
    input: ApprovalGuardClientInput<TSubject, TAction>
  ): Promise<ApprovalHoldResult<TSubject, TAction> | null>;
  readonly isHold: typeof isApprovalHoldResult;
  readonly holdNotice: typeof createApprovalHoldNotice;
}

/** Builds the standard HTTP 202 body for a held approval action. */
export function createApprovalHoldNotice<
  TSubject extends string = string,
  TAction extends string = string,
>(
  subjectType: TSubject,
  action: TAction,
  requestId: string
): ApprovalHoldNotice<TSubject, TAction> {
  return {
    success: true,
    pendingApproval: true,
    approvalRequestId: requestId,
    subjectType,
    action,
    messageKey: `holdNotice.${subjectType}.${action}`,
  };
}

/** Type guard for {@link ApprovalHoldResult}. */
export function isApprovalHoldResult(value: unknown): value is ApprovalHoldResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.pendingApproval === true &&
    typeof candidate.approvalRequestId === 'string' &&
    candidate.approvalRequestId.length > 0 &&
    candidate.status === 'pending' &&
    typeof candidate.subjectType === 'string' &&
    typeof candidate.action === 'string'
  );
}

function parseUserId(raw: unknown, strict: boolean): number | null {
  if (strict) {
    return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 ? raw : null;
  }
  const id =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && raw.trim().length > 0
        ? Number(raw)
        : Number.NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

function requestIdString(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.length > 0) return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return null;
}

/** Creates a fail-closed approval guard client bound to an addon's engine and error factories. */
export function createApprovalGuardClient<
  TSubject extends string = string,
  TAction extends string = string,
>(options: ApprovalGuardClientOptions): ApprovalGuardClient<TSubject, TAction> {
  const strict = options.strictUserId === true;

  const failUnavailable = (subjectType: TSubject): never => {
    options.onUnavailable?.(subjectType);
    throw options.createUnavailableError(
      APPROVAL_UNAVAILABLE_MESSAGE,
      APPROVAL_UNAVAILABLE_KEY,
      subjectType
    );
  };

  return {
    async askApproval(
      input: ApprovalGuardClientInput<TSubject, TAction>
    ): Promise<ApprovalHoldResult<TSubject, TAction> | null> {
      const requesterId = parseUserId(input.userId, strict);
      if (requesterId === null) {
        throw options.createBadActorError(
          'A valid signed-in user id is required for approval-gated actions'
        );
      }

      const actorUserId =
        input.actorId === undefined ? requesterId : parseUserId(input.actorId, true);
      if (actorUserId === null) {
        throw options.createBadActorError(
          'A valid actor id is required for approval-gated actions'
        );
      }

      const engine = options.getEngine();
      if (!engine || typeof engine.guard !== 'function') {
        return failUnavailable(input.subjectType);
      }

      const result = await engine.guard({
        subjectType: input.subjectType,
        subjectId: String(input.subjectId),
        action: input.action,
        proposedChange: input.proposedChange ?? null,
        actor: {
          userId: actorUserId,
          email: input.actorEmail ?? '',
        },
      });

      if (result?.status === 'allowed') return null;
      if (result?.status === 'held') {
        const requestId = requestIdString(result.requestId);
        if (requestId !== null) {
          return {
            pendingApproval: true,
            approvalRequestId: requestId,
            status: 'pending',
            subjectType: input.subjectType,
            action: input.action,
          };
        }
      }
      return failUnavailable(input.subjectType);
    },
    isHold: isApprovalHoldResult,
    holdNotice: createApprovalHoldNotice,
  };
}

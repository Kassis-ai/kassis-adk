/**
 * The caller of a handler the host invokes for a signed-in person: outcome counts, a change
 * preview or apply, an analytics pull, or a capability another addon consumes for a user.
 * A handler never runs without one. A missing caller is an error (KADK-618). It is never
 * answered as if every user had asked.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';
import type { AddonPrincipal } from './addonIdentity.js';

/**
 * Who a handler answers for, with what the addon needs to apply its own access rule.
 * The host builds it for each call from the user's current grants and never reuses it
 * for another user.
 */
export interface AddonCaller {
  /** Issued by the host to this addon for the caller. Pass it to facades. */
  readonly principal: AddonPrincipal;
  /** Permission names the caller holds when the call is made. */
  readonly permissions: readonly string[];
  readonly departmentIds: readonly number[];
  readonly jurisdictionCodes: readonly string[];
  /** Data-sensitivity clearance name. Null means the lowest level. */
  readonly clearance: string | null;
}

/** Thrown by the SDK guards. `code` and `issue` carry the KADK finding. */
export class AddonContractError extends Error {
  readonly code: KadkIssue['code'];
  readonly issue: KadkIssue;

  constructor(issue: KadkIssue) {
    super(`${issue.code} ${issue.message}`);
    this.name = 'AddonContractError';
    this.code = issue.code;
    this.issue = issue;
  }
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumberList(value: unknown): value is readonly number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number');
}

function isPrincipalShape(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value['kind'] !== 'user' && value['kind'] !== 'service') return false;
  const userId = value['userId'];
  return userId === null || typeof userId === 'number';
}

function refusal(operation: string, need: string): AddonContractError {
  return new AddonContractError(createKadkIssue('KADK-618', operation, { operation, need }));
}

/**
 * Returns the caller, or throws KADK-618 when the value is missing or is not a caller.
 * This checks the shape only: the host's facades still verify the principal.
 */
export function assertAddonCaller(value: unknown, operation: string): AddonCaller {
  const shaped =
    isRecord(value) &&
    isPrincipalShape(value['principal']) &&
    isStringList(value['permissions']) &&
    isNumberList(value['departmentIds']) &&
    isStringList(value['jurisdictionCodes']) &&
    (value['clearance'] === null || typeof value['clearance'] === 'string');
  if (!shaped) throw refusal(operation, 'a caller issued by the host');
  return value as unknown as AddonCaller;
}

/** As `assertAddonCaller`, and the caller must be a signed-in person, not a service. */
export function assertUserCaller(value: unknown, operation: string): AddonCaller {
  const caller = assertAddonCaller(value, operation);
  if (caller.principal.kind !== 'user' || caller.principal.userId === null) {
    throw refusal(operation, 'a signed-in user');
  }
  return caller;
}

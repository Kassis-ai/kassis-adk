/**
 * Owner types: record types of an addon that documents, party links or flags hang on. The
 * addon that owns the record decides who may view or edit what hangs on it, through
 * `canAccessOwner`. The default is closed: an owner type without a rule is open to nobody.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';
import { assertUserCaller, type AddonCaller } from '../context/addonCaller.js';
import type { JsonObject } from '../json.js';

/** `view` reads what hangs on the owner. `edit` adds, changes or removes it. */
export type OwnerAccessAction = 'view' | 'edit';

/**
 * The owning addon's own rule for one record. The host asks it for the signed-in user before
 * each read and each write. Only `true` allows. `false`, a throw or no answer refuses.
 */
export type OwnerAccessRule = (
  caller: AddonCaller,
  ownerId: string,
  action: OwnerAccessAction
) => Promise<boolean>;

/** A record type documents can be attached to. `prismaModel` names a model the host client can read. */
export type DocumentableContribution = {
  ownerType: string;
  label: string;
  idField: string;
  allowedCategories: string[];
  prismaModel: string;
  select: Record<string, boolean>;
  idCast: 'integer' | 'string';
  docProp: string;
  existenceChecker: (id: string | number) => Promise<boolean>;
  /**
   * Who may view or edit the documents of an owner. Left out: nobody, on a host that declares
   * `owners.access`.
   */
  canAccessOwner?: OwnerAccessRule;
};

export type LinkableContribution = {
  ownerType: string;
  allowedRoles?: string[];
  /**
   * Who may view or edit the party links of an owner. Left out: nobody, on a host that declares
   * `owners.access`.
   */
  canAccessOwner?: OwnerAccessRule;
};

export type ResourceId = string | number;

export type FlaggableResourceModel = {
  findUnique: (args: { where: { id: ResourceId } }) => Promise<{ id: ResourceId } | null>;
  findMany: (args: {
    where: { id: { in: ResourceId[] } };
    select?: Record<string, boolean>;
    take?: number;
  }) => Promise<Array<{ id: ResourceId }>>;
};

/** Host-specific: the host's snapshot strategy returns an untyped value. */
export type FlaggableContribution = {
  ownerType: string;
  config: {
    resourceModel: () => FlaggableResourceModel;
    idType?: 'int' | 'uuid';
    snapshotStrategy?: (ownerId: ResourceId) => Promise<JsonObject | null>;
  };
  /**
   * Who may view or edit the flags of an owner. Left out: nobody, on a host that declares
   * `owners.flagAccess`.
   */
  canAccessOwner?: OwnerAccessRule;
};

/** The part of an owner registration the access decision reads. */
export type OwnerAccessRegistration = {
  readonly ownerType: string;
  readonly canAccessOwner?: OwnerAccessRule | undefined;
};

/**
 * KADK-229, a warning, when an owner type is registered without a rule. The registration
 * still loads. A host that refuses a read or write of such an owner uses KADK-625.
 */
export function ownerAccessFinding(contribution: OwnerAccessRegistration): KadkIssue | null {
  return typeof contribution.canAccessOwner === 'function'
    ? null
    : createKadkIssue('KADK-229', 'canAccessOwner', { value: contribution.ownerType });
}

/**
 * The decision a host enforces. Throws KADK-618 without a signed-in user. No rule, a rule
 * that throws, and any answer other than `true` all refuse.
 */
export async function ownerAccessAllows(
  contribution: OwnerAccessRegistration,
  caller: AddonCaller | null | undefined,
  ownerId: string,
  action: OwnerAccessAction
): Promise<boolean> {
  const user = assertUserCaller(caller, `${contribution.ownerType} ${action}`);
  if (typeof contribution.canAccessOwner !== 'function') return false;
  try {
    return (await contribution.canAccessOwner(user, ownerId, action)) === true;
  } catch {
    return false;
  }
}

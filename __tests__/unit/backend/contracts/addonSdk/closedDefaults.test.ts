import {
  getKadkCode,
  manifestAccessFindings,
  manifestRecordViewPolicy,
  ownerAccessAllows,
  ownerAccessFinding,
  validateManifestV2,
  type AddonCaller,
  type OwnerAccessAction,
} from '@kassis/addon-sdk';
import { createTestContext, testCaller, testServiceCaller } from '@kassis/addon-testkit';
import { describe, expect, it, vi } from 'vitest';

const manifest = {
  manifestVersion: 2,
  id: 'acme-notes',
  name: 'Acme notes',
  version: '1.0.0',
  publisher: 'acme',
  tier: 1,
  hostApi: '^1.0.0',
  permissions: [{ name: 'acme-notes.view' }],
  resourceTypes: [
    { type: 'acme:note', label: 'Note', abilities: {}, viewPermissions: ['acme-notes.view'] },
    { type: 'acme:draft', label: 'Draft', abilities: {} },
    { type: 'acme:empty', label: 'Empty', abilities: {}, viewPermissions: [''] },
  ],
};

describe('a record type that lists no view permission (KADK-133)', () => {
  it('reads a type listed twice with the permissions every entry names', () => {
    const twice = {
      resourceTypes: [
        { type: 'acme:note', viewPermissions: ['acme-notes.view', 'acme-notes.audit'] },
        { type: 'acme:note', viewPermissions: ['acme-notes.view'] },
        { type: 'acme:draft', viewPermissions: ['acme-notes.view'] },
        { type: 'acme:draft' },
      ],
    };
    expect(manifestRecordViewPolicy(twice)).toEqual([
      { type: 'acme:note', viewPermissions: ['acme-notes.view'] },
      { type: 'acme:draft', viewPermissions: [] },
    ]);
  });

  it('is reported per type as a warning', () => {
    const findings = manifestAccessFindings(manifest);
    expect(findings.map((row) => [row.code, row.path])).toEqual([
      ['KADK-133', 'resourceTypes[1].viewPermissions'],
      ['KADK-133', 'resourceTypes[2].viewPermissions'],
    ]);
    expect(findings[0]?.message).toContain("'acme:draft'");
    expect(getKadkCode('KADK-133').severity).toBe('warning');
  });

  it('does not refuse a package that installs under host API 1 today', () => {
    expect(validateManifestV2(manifest)).toEqual({ ok: true, issues: [] });
  });

  it('is read as nobody, and a broken manifest declares nothing', () => {
    expect(manifestRecordViewPolicy(manifest)).toEqual([
      { type: 'acme:note', viewPermissions: ['acme-notes.view'] },
      { type: 'acme:draft', viewPermissions: [] },
      { type: 'acme:empty', viewPermissions: [] },
    ]);
    for (const broken of [null, [], { resourceTypes: 'x' }, { resourceTypes: [null, {}] }]) {
      expect(manifestRecordViewPolicy(broken)).toEqual([]);
      expect(manifestAccessFindings(broken)).toEqual([]);
    }
  });
});

describe('the access rule of an owner type', () => {
  const caller: AddonCaller = testCaller();

  it('gets the caller, the owner and the action, and only true allows', async () => {
    const canAccessOwner = vi.fn(
      async (_caller: AddonCaller, _id: string, action: OwnerAccessAction) => action === 'view'
    );
    const owner = { ownerType: 'acme:note', canAccessOwner };
    expect(await ownerAccessAllows(owner, caller, '5', 'view')).toBe(true);
    expect(await ownerAccessAllows(owner, caller, '5', 'edit')).toBe(false);
    expect(canAccessOwner.mock.calls).toEqual([
      [caller, '5', 'view'],
      [caller, '5', 'edit'],
    ]);
    const truthy = { ownerType: 'acme:note', canAccessOwner: async () => 'yes' as unknown as boolean };
    expect(await ownerAccessAllows(truthy, caller, '5', 'view')).toBe(false);
  });

  it('refuses everybody without a rule or when the rule throws', async () => {
    expect(await ownerAccessAllows({ ownerType: 'acme:note' }, caller, '5', 'view')).toBe(false);
    const throws = {
      ownerType: 'acme:note',
      canAccessOwner: async (): Promise<boolean> => {
        throw new Error('database is down');
      },
    };
    expect(await ownerAccessAllows(throws, caller, '5', 'view')).toBe(false);
  });

  it('is an error without a signed-in user (KADK-618), and the rule is not asked', async () => {
    const canAccessOwner = vi.fn(async () => true);
    const owner = { ownerType: 'acme:note', canAccessOwner };
    for (const nobody of [null, undefined, testServiceCaller()]) {
      await expect(ownerAccessAllows(owner, nobody, '5', 'view')).rejects.toMatchObject({
        code: 'KADK-618',
      });
    }
    expect(canAccessOwner).not.toHaveBeenCalled();
  });

  it('is a finding when it is missing (KADK-229)', () => {
    expect(ownerAccessFinding({ ownerType: 'acme:note' })?.code).toBe('KADK-229');
    expect(ownerAccessFinding({ ownerType: 'acme:note', canAccessOwner: async () => false })).toBeNull();
    expect(getKadkCode('KADK-229').severity).toBe('warning');
  });
});

describe('route guards of the test context', () => {
  const { guards } = createTestContext({ manifest }).routes;

  it('refuse to be built without a permission, as on the host', () => {
    expect(() => guards.anyOf([])).toThrow('at least one permission');
    expect(() => guards.permission('')).toThrow('at least one permission');
    expect(typeof guards.anyOf(['acme-notes.view'])).toBe('function');
  });
});

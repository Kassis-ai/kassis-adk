import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  approvableRegistrationIssues,
  approvalSummaryIssues,
  exerciseApprovableRegistration,
} from './registration.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');

const CONTRACT_FILES = [
  'packages/addon-sdk/src/extend/approvableContract.ts',
  'packages/addon-sdk/src/context/coreFacades.ts',
  'packages/addon-sdk/tier-matrix.json',
  'packages/addon-testkit/src/coreFacadesFake.mjs',
  'packages/addon-testkit/index.d.ts',
];

const REMOVED = ['holdIfCutOver', 'gateLegacyApproval', 'approvals.cutover', 'fromEngine', 'isEnforced'];

const principal = { kind: 'user', userId: 9, email: 'approver@example.com' };

function definition(extra = {}) {
  return {
    subjectType: 'periodic_review',
    labelKey: 'approvals.subjects.periodic_review',
    actions: [{ key: 'complete', labelKey: 'approvals.actions.complete', gate: 'hold_action' }],
    fields: [],
    permissions: { view: ['aml.view'], decide: ['aml.decide'], configure: ['aml.admin'] },
    load: async () => ({ id: 'party-1' }),
    resolveMakers: async () => [4],
    onApproved: async () => undefined,
    onRejected: async () => undefined,
    ...extra,
  };
}

function applierContext() {
  return {
    subjectType: 'periodic_review',
    subjectId: 'party-1',
    action: 'complete',
    requestId: 'req-1',
    proposedChange: { decision: 'ESCALATED' },
    decidedBy: { userId: 9, email: 'approver@example.com' },
    comment: null,
    principal,
  };
}

describe('approvable registration contract', () => {
  it('registers an addon that omits describe', async () => {
    const seen = [];
    const input = definition({
      onApproved: async (ctx) => {
        seen.push(ctx.principal);
      },
    });
    expect(approvableRegistrationIssues(input)).toEqual([]);
    const result = await exerciseApprovableRegistration(input, applierContext());
    expect(result.ok).toBe(true);
    expect(result.summary).toBeNull();
    expect(result.principal).toBe(principal);
    expect(seen).toEqual([principal]);
  });

  it('registers an addon that describes the request and hands the approver principal to the applier', async () => {
    const seen = [];
    const summary = {
      title: {
        key: 'approvals.summary.periodic_review.complete',
        params: { name: 'Ada', decision: 'ESCALATED' },
      },
      facts: [{ labelKey: 'approvals.fields.decision', value: 'ESCALATED', tone: 'warn' }],
      link: { resourceType: 'party', id: 'party-1' },
    };
    const input = definition({
      describe: async () => summary,
      onApproved: async (ctx) => {
        seen.push(ctx.principal.userId);
      },
    });
    const applier = async (ctx) => {
      seen.push(ctx.principal.email);
    };
    const result = await exerciseApprovableRegistration(input, applierContext());
    await applier(applierContext());
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(approvalSummaryIssues(result.summary)).toEqual([]);
    expect(result.summary).toEqual(summary);
    expect(seen).toEqual([9, 'approver@example.com']);
  });

  it('rejects a summary whose title is a finished sentence', () => {
    const issues = approvalSummaryIssues({
      title: { key: 'Review of Ada, decision ESCALATED' },
      facts: [],
    });
    expect(issues.some((issue) => issue.includes('title.key'))).toBe(true);
  });

  it('rejects a describe value that is not a function', () => {
    const issues = approvableRegistrationIssues(definition({ describe: 'approvals.summary.review' }));
    expect(issues).toContain('describe must be a function when set');
  });

  it('rejects an empty principal and a registration that still carries a legacy field', async () => {
    const empty = await exerciseApprovableRegistration(definition(), { ...applierContext(), principal: {} });
    expect(empty.ok).toBe(false);
    expect(empty.issues).toContain('applier context principal.kind is required');
    const legacy = approvableRegistrationIssues(definition({ fromEngine: true, holdIfCutOver: true }));
    expect(legacy).toContain('fromEngine is not part of the registration');
    expect(legacy).toContain('holdIfCutOver is not part of the registration');
  });

  it('keeps cutover and legacy apply names out of the approvals contract', () => {
    const hits = [];
    for (const relative of CONTRACT_FILES) {
      const text = fs.readFileSync(path.join(repoRoot, relative), 'utf8');
      for (const token of REMOVED) {
        if (text.includes(token)) hits.push(`${relative}: ${token}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

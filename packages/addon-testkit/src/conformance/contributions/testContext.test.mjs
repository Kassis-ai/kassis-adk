import { createTestContext } from '../../createTestContext.mjs';
import { CONTRACT_PROBE_MANIFEST } from './probes.mjs';
import { testCaller } from './exercise.mjs';

const POINTS = ['registerOutcomeCounts', 'registerIndexText', 'registerChangeOperation'];

describe('test context: search agent contract', () => {
  it('records the three registrations for a tier 1 addon', () => {
    const ctx = createTestContext({ tier: 1, manifest: CONTRACT_PROBE_MANIFEST });
    for (const point of POINTS) ctx.extend[point]({ resourceType: 'acp:note' });
    expect(ctx.recorded.extend.map((entry) => entry.method)).toEqual(POINTS);
  });

  it('answers null from consumeFor, like a host with no provider for a caller', () => {
    const ctx = createTestContext({ tier: 1, manifest: CONTRACT_PROBE_MANIFEST });
    expect(ctx.capabilities.consumeFor(testCaller().principal, 'adk-contract-probe.notes')).toBeNull();
  });

  it('refuses all four for a tier 2 addon (KADK-219)', () => {
    const ctx = createTestContext({ tier: 2, manifest: { ...CONTRACT_PROBE_MANIFEST, tier: 2 } });
    for (const point of POINTS) {
      expect(() => ctx.extend[point]({ resourceType: 'acp:note' }), point).toThrow(/KADK-219/);
    }
    expect(() => ctx.capabilities.consumeFor(testCaller().principal, 'adk-contract-probe.notes')).toThrow(
      /KADK-219/
    );
    expect(ctx.recorded.extend).toEqual([]);
  });
});

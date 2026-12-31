import { describe, expect, it, vi } from 'vitest';
import {
  APPROVAL_UNAVAILABLE_KEY,
  APPROVAL_UNAVAILABLE_MESSAGE,
  createApprovalGuardClient,
  createApprovalHoldNotice,
  isApprovalHoldResult,
  type ApprovalGuardEngineLike,
} from '../../../../../packages/addon-sdk/dist/index.js';

class TestUnavailableError extends Error {
  constructor(
    message: string,
    readonly messageKey: string,
    readonly subjectType: string
  ) {
    super(message);
    this.name = 'TestUnavailableError';
  }
}

class TestBadActorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TestBadActorError';
  }
}

function makeClient(options: {
  engine: ApprovalGuardEngineLike | null;
  strictUserId?: boolean;
  onUnavailable?: (subjectType: string) => void;
}) {
  return createApprovalGuardClient<'screening_review' | 'list_entry', 'decide' | 'revoke'>({
    getEngine: () => options.engine,
    createUnavailableError: (message, messageKey, subjectType) =>
      new TestUnavailableError(message, messageKey, subjectType),
    createBadActorError: (message) => new TestBadActorError(message),
    strictUserId: options.strictUserId,
    onUnavailable: options.onUnavailable,
  });
}

describe('CMF-08 approvalGuard', () => {
  it('exposes canonical unavailable key and message', () => {
    expect(APPROVAL_UNAVAILABLE_KEY).toBe('approvalHold.engineUnavailable');
    expect(APPROVAL_UNAVAILABLE_MESSAGE.length).toBeGreaterThan(0);
  });

  it('builds a standard 202 hold notice', () => {
    const notice = createApprovalHoldNotice('list_entry', 'decide', 'req-123');
    expect(notice).toEqual({
      success: true,
      pendingApproval: true,
      approvalRequestId: 'req-123',
      subjectType: 'list_entry',
      action: 'decide',
      messageKey: 'holdNotice.list_entry.decide',
    });
  });

  it('narrows valid hold results and rejects invalid shapes', () => {
    expect(
      isApprovalHoldResult({
        pendingApproval: true,
        approvalRequestId: 'req-1',
        status: 'pending',
        subjectType: 'list_entry',
        action: 'decide',
      })
    ).toBe(true);
    expect(isApprovalHoldResult(null)).toBe(false);
    expect(isApprovalHoldResult({ pendingApproval: false })).toBe(false);
    expect(
      isApprovalHoldResult({
        pendingApproval: true,
        approvalRequestId: '',
        status: 'pending',
        subjectType: 'list_entry',
        action: 'decide',
      })
    ).toBe(false);
    expect(
      isApprovalHoldResult({
        pendingApproval: true,
        approvalRequestId: 'req-1',
        status: 'allowed',
        subjectType: 'list_entry',
        action: 'decide',
      })
    ).toBe(false);
  });

  it('returns null when the engine allows the action', async () => {
    const guard = vi.fn().mockResolvedValue({ status: 'allowed' });
    const client = makeClient({ engine: { guard } });
    const result = await client.askApproval({
      subjectType: 'list_entry',
      subjectId: 42,
      action: 'decide',
      userId: '7',
      actorEmail: 'maker@example.com',
      proposedChange: { status: 'approved' },
    });
    expect(result).toBeNull();
    expect(guard).toHaveBeenCalledWith({
      subjectType: 'list_entry',
      subjectId: '42',
      action: 'decide',
      proposedChange: { status: 'approved' },
      actor: { userId: 7, email: 'maker@example.com' },
    });
  });

  it('returns a typed hold result when the engine holds the action', async () => {
    const guard = vi.fn().mockResolvedValue({ status: 'held', requestId: 'req-99' });
    const client = makeClient({ engine: { guard } });
    const result = await client.askApproval({
      subjectType: 'screening_review',
      subjectId: 'scr-1',
      action: 'revoke',
      userId: 12,
    });
    expect(result).toEqual({
      pendingApproval: true,
      approvalRequestId: 'req-99',
      status: 'pending',
      subjectType: 'screening_review',
      action: 'revoke',
    });
    expect(client.isHold(result)).toBe(true);
    expect(client.holdNotice(result!.subjectType, result!.action, result!.approvalRequestId)).toEqual({
      success: true,
      pendingApproval: true,
      approvalRequestId: 'req-99',
      subjectType: 'screening_review',
      action: 'revoke',
      messageKey: 'holdNotice.screening_review.revoke',
    });
  });

  it('fails closed and invokes onUnavailable when the engine is missing', async () => {
    const onUnavailable = vi.fn();
    const client = makeClient({ engine: null, onUnavailable });
    await expect(
      client.askApproval({
        subjectType: 'list_entry',
        subjectId: 'e-1',
        action: 'decide',
        userId: 5,
      })
    ).rejects.toMatchObject({
      name: 'TestUnavailableError',
      message: APPROVAL_UNAVAILABLE_MESSAGE,
      messageKey: APPROVAL_UNAVAILABLE_KEY,
      subjectType: 'list_entry',
    });
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(onUnavailable).toHaveBeenCalledWith('list_entry');
  });

  it('fails closed when the engine returns unavailable, null, or held without requestId', async () => {
    for (const response of [
      { status: 'unavailable' },
      null,
      { status: 'held' },
      { status: 'held', requestId: '' },
      { status: 'unexpected' },
    ]) {
      const onUnavailable = vi.fn();
      const client = makeClient({
        engine: { guard: vi.fn().mockResolvedValue(response) },
        onUnavailable,
      });
      await expect(
        client.askApproval({
          subjectType: 'list_entry',
          subjectId: 'e-1',
          action: 'decide',
          userId: 5,
        })
      ).rejects.toBeInstanceOf(TestUnavailableError);
      expect(onUnavailable).toHaveBeenCalledWith('list_entry');
    }
  });

  it('converts finite numeric requestId to string on held response', async () => {
    const client = makeClient({
      engine: { guard: vi.fn().mockResolvedValue({ status: 'held', requestId: 404 }) },
    });
    const result = await client.askApproval({
      subjectType: 'list_entry',
      subjectId: 'e-2',
      action: 'decide',
      userId: 5,
    });
    expect(result?.approvalRequestId).toBe('404');
  });

  it('enforces strictUserId when enabled', async () => {
    const guard = vi.fn().mockResolvedValue({ status: 'allowed' });
    const client = makeClient({ engine: { guard }, strictUserId: true });
    for (const bad of ['7', 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, null, undefined, true]) {
      await expect(
        client.askApproval({
          subjectType: 'screening_review',
          subjectId: 's-1',
          action: 'decide',
          userId: bad,
        })
      ).rejects.toBeInstanceOf(TestBadActorError);
    }
    expect(guard).not.toHaveBeenCalled();
    expect(
      await client.askApproval({
        subjectType: 'screening_review',
        subjectId: 's-1',
        action: 'decide',
        userId: 7,
      })
    ).toBeNull();
  });

  it('coerces numeric strings in default mode while rejecting invalid actors', async () => {
    const guard = vi.fn().mockResolvedValue({ status: 'allowed' });
    const client = makeClient({ engine: { guard } });
    for (const bad of ['', '   ', 'abc', 0, -3, 2.2, Number.NaN, null, undefined, true, false, {}]) {
      await expect(
        client.askApproval({
          subjectType: 'list_entry',
          subjectId: 'e-1',
          action: 'decide',
          userId: bad,
        })
      ).rejects.toBeInstanceOf(TestBadActorError);
    }
    expect(guard).not.toHaveBeenCalled();
    await client.askApproval({
      subjectType: 'list_entry',
      subjectId: 'e-1',
      action: 'decide',
      userId: ' 19 ',
    });
    expect(guard).toHaveBeenCalledWith(
      expect.objectContaining({ actor: { userId: 19, email: '' } })
    );
  });

  it('uses actorId when provided and rejects invalid actorId', async () => {
    const guard = vi.fn().mockResolvedValue({ status: 'allowed' });
    const client = makeClient({ engine: { guard } });
    await expect(
      client.askApproval({
        subjectType: 'list_entry',
        subjectId: 'e-1',
        action: 'decide',
        userId: 5,
        actorId: 0,
      })
    ).rejects.toBeInstanceOf(TestBadActorError);
    await client.askApproval({
      subjectType: 'list_entry',
      subjectId: 'e-1',
      action: 'decide',
      userId: 5,
      actorId: 99,
      actorEmail: 'delegated@example.com',
    });
    expect(guard).toHaveBeenCalledWith(
      expect.objectContaining({ actor: { userId: 99, email: 'delegated@example.com' } })
    );
  });
});

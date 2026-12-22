/**
 * A capability that answers for a caller. The provider gives `forCaller`, the consumer asks
 * with `ctx.capabilities.consumeFor(principal, id)`, and the host turns the consumer's
 * principal into a caller issued to the provider.
 */
import { createKadkIssue } from '../codes/kadkCodes.js';
import { AddonContractError, assertAddonCaller, type AddonCaller } from './addonCaller.js';
import type { CapabilityProvision } from './runtimeFacades.js';

/** Who asked for the capability: an addon id, or `core` when the host itself calls. */
export type CapabilityConsumer = {
  readonly addonId: string;
};

export type CapabilityForCaller<C extends object = object> = (
  caller: AddonCaller,
  consumer: CapabilityConsumer
) => C;

export type CallerOnlyCapability<C extends object = object> = {
  capabilityId: string;
  version: string;
  forCaller: CapabilityForCaller<C>;
};

/**
 * A provision that serves callers only. `implementation` is a stand-in whose every method
 * throws KADK-618, so plain `consume` never answers without a caller, on any host. The
 * returned `forCaller` throws the same code when it is called without a caller or without
 * the consumer, before the provider's own function runs.
 */
export function callerOnlyCapability<C extends object>(
  capability: CallerOnlyCapability<C>
): CapabilityProvision<C> {
  const { capabilityId, version } = capability;
  const forCaller: CapabilityForCaller<C> = (caller, consumer) => {
    const checked = assertAddonCaller(caller, capabilityId);
    const named: unknown = consumer;
    const addonId =
      named !== null && typeof named === 'object'
        ? (named as { readonly addonId?: unknown }).addonId
        : undefined;
    if (typeof addonId !== 'string' || addonId.length === 0) {
      throw new AddonContractError(
        createKadkIssue('KADK-618', capabilityId, {
          operation: capabilityId,
          need: 'the consumer, named by the host',
        })
      );
    }
    return capability.forCaller(checked, { addonId });
  };
  const refuse = (method: string) => (): never => {
    throw new AddonContractError(
      createKadkIssue('KADK-618', capabilityId, {
        operation: `${capabilityId}.${method}`,
        need: 'a caller: consume it with ctx.capabilities.consumeFor',
      })
    );
  };
  const implementation = new Proxy(
    {},
    {
      get: (_target, property) =>
        typeof property === 'string' && property !== 'then' ? refuse(property) : undefined,
    }
  ) as C;
  return { capabilityId, version, implementation, forCaller, callerRequired: true };
}

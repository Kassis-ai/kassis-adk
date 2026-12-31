/**
 * Additive typed DB model delegates and typed runtime host context helpers.
 *
 * Keeps `AddonTier1DataClient` and `AddonContext` untouched while giving
 * addons strongly typed Prisma-style delegates and capability consumers
 * without `any` or ad-hoc `Record<string, unknown>` casts.
 */
import type { AddonIdentity, AddonLogger, TenantScope } from './addonIdentity.js';
import type { CoreFacades } from './coreFacades.js';
import type { AddonTier1DataClient } from './dataClient.js';
import type { EventsFacade, RoutesFacade } from './platformFacades.js';
import type { JobsFacade } from './runtimeFacades.js';
import type { SqlNamespace } from './tier1HostTypes.js';
import type { PrincipalFacade } from './tier1PlatformMembers.js';

/**
 * Structural contract for a Prisma-style model delegate.
 * Uses method syntax so narrower typed delegates assign cleanly without `any`.
 */
export interface AddonModelDelegate<TRow = Record<string, unknown>> {
  findMany(args?: object): Promise<TRow[]>;
  findFirst(args?: object): Promise<TRow | null>;
  findUnique(args?: object): Promise<TRow | null>;
  create(args?: object): Promise<TRow>;
  createMany(args?: object): Promise<{ count: number }>;
  update(args?: object): Promise<TRow>;
  updateMany(args?: object): Promise<{ count: number }>;
  upsert(args?: object): Promise<TRow>;
  delete(args?: object): Promise<TRow>;
  deleteMany(args?: object): Promise<{ count: number }>;
  count(args?: object): Promise<number>;
  aggregate(args?: object): Promise<Record<string, unknown>>;
  groupBy(args?: object): Promise<Array<Record<string, unknown>>>;
}

/**
 * Tier 1 data client narrowed with an addon's own typed model delegates
 * and a typed `$transaction` callback client.
 */
export type AddonTypedDataClient<
  TModels extends Record<string, AddonModelDelegate<object>>,
> = Omit<AddonTier1DataClient, '$transaction'> & {
  $transaction<T>(work: (tx: AddonTypedDataClient<TModels>) => Promise<T>): Promise<T>;
} & TModels;

/** Typed consumer view over an addon's consumed capabilities. */
export interface AddonCapabilityConsumer<
  TCapabilities extends Record<string, unknown> = Record<string, unknown>,
> {
  consume<K extends keyof TCapabilities & string>(id: K): TCapabilities[K] | null;
}

/**
 * Typed runtime host context shape for addon services and helpers that
 * receive a partial or full `AddonContext` without `Record<string, unknown>` casts.
 */
export interface AddonRuntimeHostContext<
  TCapabilities extends Record<string, unknown> = Record<string, unknown>,
> {
  readonly addon?: AddonIdentity;
  readonly tenant?: TenantScope;
  readonly logger?: AddonLogger;
  readonly principal?: PrincipalFacade;
  readonly events?: EventsFacade;
  readonly routes?: RoutesFacade;
  readonly sql?: SqlNamespace;
  readonly jobs?: JobsFacade;
  readonly core?: CoreFacades;
  readonly capabilities?: AddonCapabilityConsumer<TCapabilities>;
}

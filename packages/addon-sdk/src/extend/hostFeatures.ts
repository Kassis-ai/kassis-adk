/**
 * Parts of host API 1 that a host takes on one at a time. A host lists the ids it implements
 * in `hostFeatures` of `GET /api/v1/adk/catalog`. The conformance suite tests a feature only
 * on a host that lists it, and a host that lists none still passes.
 */
export const HOST_FEATURE_IDS = [
  'analytics.viewer',
  'capabilities.caller',
  'changes.batch',
  'changes.operations',
  'owners.access',
  'owners.flagAccess',
  'records.copies',
  'records.outsider',
  'records.viewPermissions',
  'search.indexText',
  'search.outcomeCounts',
] as const;

export type HostFeatureId = (typeof HOST_FEATURE_IDS)[number];

/** The `ctx` members an addon may call only on a host that declares the feature. */
export const HOST_FEATURE_METHODS: Readonly<Record<HostFeatureId, readonly string[]>> = {
  'analytics.viewer': [],
  'capabilities.caller': ['ctx.capabilities.consumeFor'],
  'changes.batch': [],
  'changes.operations': ['ctx.extend.registerChangeOperation'],
  'owners.access': [],
  'owners.flagAccess': [],
  'records.copies': [],
  'records.outsider': [],
  'records.viewPermissions': [],
  'search.indexText': ['ctx.extend.registerIndexText'],
  'search.outcomeCounts': ['ctx.extend.registerOutcomeCounts'],
};

/** The known feature ids in a catalog's `hostFeatures`. See `unknownHostFeaturesOf` for the rest. */
export function hostFeaturesOf(catalog: unknown): readonly HostFeatureId[] {
  if (catalog === null || typeof catalog !== 'object') return [];
  const listed: unknown = (catalog as { readonly hostFeatures?: unknown }).hostFeatures;
  if (!Array.isArray(listed)) return [];
  return HOST_FEATURE_IDS.filter((id) => listed.includes(id));
}

/**
 * What a catalog lists in `hostFeatures` that this kit version does not know: a misspelt id,
 * or one of a later kit. Nothing tests such an entry, so a report must show it.
 */
export function unknownHostFeaturesOf(catalog: unknown): readonly string[] {
  if (catalog === null || typeof catalog !== 'object') return [];
  const listed: unknown = (catalog as { readonly hostFeatures?: unknown }).hostFeatures;
  if (!Array.isArray(listed)) return [];
  const known: readonly string[] = HOST_FEATURE_IDS;
  return listed
    .map((id: unknown) => (typeof id === 'string' ? id : JSON.stringify(id) ?? String(id)))
    .filter((id) => !known.includes(id));
}

/**
 * @deprecated Import from `@kassis/addon-api` instead.
 * This package re-exports that protocol for one minor release.
 */
export {
  PublisherTrustError,
  assertPublisherTrusted,
  bindPublisherTrustInvalidation,
  buildCanonicalManifestString,
  canonicalJsonStringify,
  computeAddonContentHash,
  computeUiContentHash,
  configurePublisherTrustDb,
  configurePublisherTrustSeed,
  diffManifestSurface,
  fingerprintPublicKey,
  hashAddonContentFiles,
  invalidatePublisherTrustCache,
  isContentHash,
  isFirstPartyPublisher,
  isPublisherTrustError,
  keyIsTrusted,
  listAddonContentFiles,
  listUiContentFiles,
  loadMergedPublisherTrust,
  loadPublisherTrustPolicy,
  manifestSurface,
  mergePublisherTrust,
  normalizePublisherTrust,
  resolveManifestTrust,
  sha256DigestHex,
  summarizeDeploymentEvidence,
  verifyEd25519SpkiHex,
} from '@kassis/addon-api';

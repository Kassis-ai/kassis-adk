/**
 * Publisher trust evaluation shared by the host and the kit.
 * The seed ships in @kassis/addon-api (trust/publisher-trust.json). Callers
 * pass that path to configurePublisherTrustSeed before loading a policy.
 */
export {
  PublisherTrustError,
  isPublisherTrustError,
} from './publisherTrust/publisherTrustError.mjs';
export {
  fingerprintPublicKey,
  isFirstPartyPublisher,
  assertPublisherTrusted,
  keyIsTrusted,
  resolveManifestTrust,
} from './publisherTrust/publisherTrustResolve.mjs';
export {
  loadPublisherTrustPolicy,
  configurePublisherTrustSeed,
  configurePublisherTrustDb,
  invalidatePublisherTrustCache,
  bindPublisherTrustInvalidation,
  loadMergedPublisherTrust,
} from './publisherTrust/publisherTrustLoad.mjs';
export { normalizePublisherTrust } from './publisherTrust/publisherTrustNormalize.mjs';
export { mergePublisherTrust } from './publisherTrust/publisherTrustMerge.mjs';

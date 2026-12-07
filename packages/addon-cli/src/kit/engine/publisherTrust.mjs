import { configurePublisherTrustSeed } from '@kassis/adk-protocol';
import { checkoutFile, isPacked } from './kitPaths.mjs';

// The seed lives in @kassis/addon-api. The packed CLI reads the copy beside lib/.
if (!isPacked()) {
  const seed = checkoutFile(
    import.meta.url,
    'packages',
    'addon-api',
    'trust',
    'publisher-trust.json'
  );
  if (seed) configurePublisherTrustSeed(seed);
}

export {
  PublisherTrustError,
  assertPublisherTrusted,
  fingerprintPublicKey,
  isPublisherTrustError,
  keyIsTrusted,
  loadPublisherTrustPolicy,
} from '@kassis/adk-protocol';

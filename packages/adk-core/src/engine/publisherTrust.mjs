import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { configurePublisherTrustSeed } from '@kassis/addon-api/protocol';
import { isPacked } from './kitPaths.mjs';

// The kit seed ships in @kassis/addon-api. The packed CLI reads the copy beside lib/.
if (!isPacked()) {
  const seed = fileURLToPath(import.meta.resolve('@kassis/addon-api/trust/publisher-trust.json'));
  if (fs.existsSync(seed)) configurePublisherTrustSeed(seed);
}

export {
  PublisherTrustError,
  assertPublisherTrusted,
  fingerprintPublicKey,
  isPublisherTrustError,
  keyIsTrusted,
  loadPublisherTrustPolicy,
} from '@kassis/addon-api/protocol';
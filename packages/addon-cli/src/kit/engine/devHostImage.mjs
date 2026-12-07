/**
 * Image `kassis-addon dev` uses when no flag, KASSIS_DEVHOST_IMAGE, or
 * ~/.kassis/devhost.json is set. The clean-room journey checks this same tag.
 * Kassis release publishes it as `latest` (P22). It is not on GHCR until then.
 */
export const DEFAULT_DEVHOST_IMAGE = 'ghcr.io/kassis-ai/kassis-devhost:latest';

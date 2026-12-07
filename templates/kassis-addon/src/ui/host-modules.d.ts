/**
 * Loads the ambient modules for `@kassis/host-sdk` and `@kassis/addon-ui`.
 * The running host serves those names. This file is not imported by the UI
 * entry, so the page bundle does not include it.
 */
import '@kassis/addon-api/host';

/**
 * Addon catalogs and the translation hook. Addons do not import i18next.
 */

export interface TranslationTree {
  [key: string]: string | TranslationTree;
}

export type AddonLocaleLoader = () => Promise<{ default: TranslationTree } | TranslationTree>;

export interface RegisterAddonLocales {
  (addonId: string, loaders: Record<string, AddonLocaleLoader>): Promise<void>;
}

export interface AddonTranslation {
  t(key: string, options?: Record<string, string | number>): string;
  locale: string;
}

export interface UseAddonTranslation {
  (addonId: string): AddonTranslation;
}

export interface UseLocale {
  (): string;
}

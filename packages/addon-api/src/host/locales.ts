export type TranslationTree = { [key: string]: string | TranslationTree };

export type AddonLocaleLoaders = Record<
  string,
  () => Promise<{ default: TranslationTree } | TranslationTree>
>;

export interface AddonTranslationApi {
  t: (key: string, options?: Record<string, string | number>) => string;
  locale: string;
}

export type RegisterAddonLocales = (addonId: string, loaders: AddonLocaleLoaders) => Promise<void>;

export declare const registerAddonLocales: RegisterAddonLocales;

export type UseAddonTranslation = (addonId: string) => AddonTranslationApi;

export declare const useAddonTranslation: UseAddonTranslation;

export type UseLocale = () => string;

export declare const useLocale: UseLocale;

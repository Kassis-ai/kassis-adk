import type { ComponentType } from 'react';
import { registerAddonLocales } from '@kassis/host-sdk';
import { AddonHomePage } from './pages/home.js';

interface AddonRoute {
  readonly path: string;
  readonly component: ComponentType;
  readonly pageKey: string;
  readonly pageName: string;
  readonly guard: { readonly type: 'permission'; readonly permission: string };
  readonly addon: { readonly name: string };
}

export const routes: readonly AddonRoute[] = [
  {
    path: '/__ADDON_ID__',
    component: AddonHomePage,
    pageKey: '__ADDON_ID__',
    pageName: '__ADDON_NAME__',
    guard: { type: 'permission', permission: '__ADDON_ID__.view' },
    addon: { name: '__ADDON_ID__' },
  },
];

export function register(): void {
  void registerAddonLocales('__ADDON_ID__', {
    en: () => import('./locales/en.json'),
    fr: () => import('./locales/fr.json'),
  });
}

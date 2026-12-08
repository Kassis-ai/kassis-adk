import type { JSX } from 'react';
import { useAddonTranslation } from '@kassis/host-sdk';

const ADDON_ID = '__ADDON_ID__' as const;

export function AddonHomePage(): JSX.Element {
  const { t } = useAddonTranslation(ADDON_ID);
  return (
    <section>
      <h1>{t('pages.home.title')}</h1>
    </section>
  );
}

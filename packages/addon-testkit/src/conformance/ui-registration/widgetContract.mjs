/**
 * Widget definition fields from the host contract (`AddonWidgetDefinition`).
 * The catalog must list each layout hint it reads and say that it scopes by domain.
 */
export const widgetLayoutHintKeys = [
  'defaultSpan',
  'minSpan',
  'aspectRatio',
  'placementHint',
  'hasOwnHeader',
];

/**
 * @param {unknown} catalog
 * @returns {{ ok: boolean, detail: string }}
 */
export function widgetContractStatus(catalog) {
  const widgets =
    catalog && typeof catalog === 'object' && 'widgets' in catalog ? catalog.widgets : null;
  if (!widgets || typeof widgets !== 'object') {
    return { ok: false, detail: 'catalog has no widgets section' };
  }
  const listed = Array.isArray(widgets.layoutHints) ? widgets.layoutHints : [];
  const missing = widgetLayoutHintKeys.filter((key) => !listed.includes(key));
  const domains = widgets.domains === true;
  const problems = [];
  if (missing.length > 0) problems.push(`missing layout hints ${missing.join(', ')}`);
  if (!domains) problems.push('widgets.domains is not true');
  return problems.length === 0
    ? { ok: true, detail: `${widgetLayoutHintKeys.length} layout hints and domain scoping` }
    : { ok: false, detail: problems.join('; ') };
}

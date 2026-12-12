import { conformanceCase } from '../result.mjs';
import { symbolCases } from '../symbolCases.mjs';
import { hostSlotIds } from './hostSlots.mjs';
import { widgetContractStatus } from './widgetContract.mjs';

/** @param {{ catalog: { status: number, parsed: unknown } }} snapshot */
export function uiRegistrationCases(snapshot) {
  const body = snapshot.catalog.parsed;
  const slots = body && typeof body === 'object' && Array.isArray(body.slots) ? body.slots : [];
  const present = new Set(slots.filter((slot) => typeof slot === 'string'));
  const missing = hostSlotIds.filter((slot) => !present.has(slot));
  const widgets = widgetContractStatus(body);
  return [
    ...symbolCases(snapshot, 'ui-registration'),
    conformanceCase(
      'ui-registration.slots',
      snapshot.catalog.status === 200 && missing.length === 0,
      missing.length === 0 ? `${hostSlotIds.length} host slots are registered` : `missing ${missing.join(', ')}`
    ),
    conformanceCase(
      'ui-registration.widget-layout',
      snapshot.catalog.status === 200 && widgets.ok,
      widgets.detail
    ),
  ];
}

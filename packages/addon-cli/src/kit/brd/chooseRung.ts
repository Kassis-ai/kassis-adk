/**
 * Lowest rung for one requirement sentence.
 * Calls find_core_feature and get_facade. A named vendor host is own-code.
 */
import { getFacade, findCoreFeature } from '../mcpDiscovery.ts';
import type { CommandResult, JsonValue } from '../types.ts';

export const PLAN_RUNG_NAMES = [
  'configuration',
  'extension-point',
  'facade',
  'own-code',
  'gap',
] as const;

export type PlanRungName = (typeof PLAN_RUNG_NAMES)[number];

export interface RungChoice {
  readonly rung: PlanRungName;
  readonly host: string;
  readonly facade: string;
  readonly featureId: string;
  readonly reason: string;
}

function isRecord(value: unknown): value is Record<string, JsonValue | undefined> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function featureOf(result: CommandResult): { id: string; facade: string } | null {
  const direct = result.data.feature;
  const listed = result.data.features;
  const source = isRecord(direct)
    ? direct
    : Array.isArray(listed) && isRecord(listed[0])
      ? listed[0]
      : null;
  if (!source) return null;
  return {
    id: typeof source.id === 'string' ? source.id : '',
    facade: typeof source.facade === 'string' ? source.facade : '',
  };
}

function egressHost(statement: string): string {
  const url = statement.match(/https?:\/\/([^/\s]+)/i);
  if (url?.[1]) return url[1].replace(/:\d+$/, '');
  const labeled = statement.match(/\b(?:egress\s+)?host\s+([A-Za-z0-9.-]+)/i);
  if (labeled?.[1] && labeled[1].toLowerCase() !== 'is') return labeled[1];
  const camel = statement.match(/\b([A-Z][a-z]+[A-Z][A-Za-z0-9]*)\b/);
  if (camel?.[1]) return camel[1];
  if (/\bvendor\b/i.test(statement)) return 'vendor';
  if (/\b(external http|http api|outbound http)\b/i.test(statement)) return 'external-http';
  return '';
}

function choice(
  rung: PlanRungName,
  reason: string,
  host = '',
  facade = '',
  featureId = ''
): RungChoice {
  return { rung, host, facade, featureId, reason };
}

export function chooseRequirementRung(statement: string): RungChoice {
  const host = egressHost(statement);
  const found = findCoreFeature({ need: statement });
  const feature = featureOf(found);
  let facade = feature?.facade ?? '';
  if (facade) {
    const lookedUp = getFacade({ method: facade });
    if (!lookedUp.ok) facade = '';
  }
  if (host) {
    return choice('own-code', 'A vendor HTTP API is own-code.', host, facade, feature?.id ?? '');
  }
  if (/\b(studio|weave|prompt)\b/i.test(statement)) {
    return choice(
      'configuration',
      'Studio, Weave, a rule, or a prompt already does this.',
      '',
      facade,
      feature?.id ?? ''
    );
  }
  if (facade.startsWith('ctx.extend.')) {
    return choice('extension-point', 'An existing contribution point does this.', '', facade, feature?.id ?? '');
  }
  if (facade && facade !== 'ctx.http.fetch') {
    return choice('facade', 'An existing facade does this.', '', facade, feature?.id ?? '');
  }
  if (facade === 'ctx.http.fetch') {
    return choice('own-code', 'A vendor HTTP API is own-code.', 'external-http', facade, feature?.id ?? '');
  }
  if (/\b(table|screen|job)\b/i.test(statement)) {
    return choice('own-code', 'The addon has to own a table, a screen, or a job.', '', '', feature?.id ?? '');
  }
  return choice('gap', 'The ADK cannot do this.', '', '', feature?.id ?? '');
}

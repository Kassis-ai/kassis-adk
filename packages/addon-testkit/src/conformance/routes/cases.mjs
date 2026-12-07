import { facadeMethodCase } from '../facadeMethods.mjs';
import { symbolCases } from '../symbolCases.mjs';

/** @param {Parameters<typeof facadeMethodCase>[0]} snapshot */
export function routeAreaCases(snapshot) {
  return [...symbolCases(snapshot, 'routes'), facadeMethodCase(snapshot, 'ctx.routes.', 'routes.methods')];
}

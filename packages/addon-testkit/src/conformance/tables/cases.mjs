import { facadeMethodCase } from '../facadeMethods.mjs';

/** @param {Parameters<typeof facadeMethodCase>[0]} snapshot */
export function tableAreaCases(snapshot) {
  return [facadeMethodCase(snapshot, 'ctx.data.', 'tables.methods')];
}

import { facadeMethodCase } from '../facadeMethods.mjs';

/** @param {Parameters<typeof facadeMethodCase>[0]} snapshot */
export function jobAreaCases(snapshot) {
  return [facadeMethodCase(snapshot, 'ctx.jobs.', 'jobs.methods')];
}

import { agentInstructionText as formatInstructions } from './engine/agentRules.mjs';

/** Instruction text shared by `rules` and the ADK page. */
export function agentInstructionText(lock: object): string {
  const text = formatInstructions(lock);
  if (typeof text !== 'string') throw new Error('Agent instructions are not text');
  return text;
}

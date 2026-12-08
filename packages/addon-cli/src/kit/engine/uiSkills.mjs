/**
 * BRD skills shipped on the version 3 draft. The signed version 2 file is not edited.
 * rules and the page both read this list, then format it with the same instruction text.
 */
import { readBundledProfile } from './profileBundle.mjs';

const UI_SKILL_KEYS = ['adk.brd-questions', 'adk.identify-feature'];

export function uiProfileSkills() {
  const profile = readBundledProfile('addon-coding-agent.v3.draft');
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  return UI_SKILL_KEYS.map((key) => skills.find((skill) => skill && skill.key === key)).filter(Boolean);
}

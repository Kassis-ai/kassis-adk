/**
 * Files a coding agent reads after `kassis adk sync`.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  formatGuardrailCheck,
  getGuardrailCatalogEntry,
  loadGuardrailCatalog,
} from './guardrailCatalog.mjs';
import { uiProfileSkills } from './uiSkills.mjs';

function withUiSkills(lock) {
  const skills = Array.isArray(lock.skills) ? [...lock.skills] : [];
  const keys = new Set(skills.map((skill) => (skill && typeof skill.key === 'string' ? skill.key : '')));
  for (const skill of uiProfileSkills()) {
    if (skill && typeof skill.key === 'string' && !keys.has(skill.key)) skills.push(skill);
  }
  return { ...lock, skills };
}

function ruleText(lock) {
  loadGuardrailCatalog();
  const lines = [
    `# ${lock.profileId} ${lock.version}`,
    '',
    `Pinned profile hash: ${lock.hash}`,
    '',
    'Read every guardrail before you edit. Fill `.kassis/attestation.json` before you finish.',
    '',
  ];
  for (const item of lock.guardrails) {
    lines.push(`## ${item.key} (${item.severity})`);
    lines.push('');
    const catalogue = getGuardrailCatalogEntry(item.key);
    if (catalogue) {
      lines.push(
        `Catalogue: group ${catalogue.group}, ${catalogue.level}. Check: ${formatGuardrailCheck(catalogue.check)}. Primary code: ${catalogue.kadkCode}.`
      );
      lines.push(catalogue.fixHint);
      lines.push('');
    }
    lines.push(item.rule);
    lines.push('');
  }
  const skills = Array.isArray(lock.skills) ? lock.skills : [];
  if (skills.length > 0) {
    lines.push('## Skills');
    lines.push('');
    lines.push('Read the skill that matches the work before you scaffold or edit that kind.');
    lines.push('');
    for (const skill of skills) {
      const key = typeof skill.key === 'string' ? skill.key : 'skill';
      const title = typeof skill.title === 'string' ? skill.title : key;
      const description =
        typeof skill.description === 'string' ? skill.description : 'See the pinned profile skill body.';
      lines.push(`### ${key}: ${title}`);
      lines.push('');
      lines.push(description);
      lines.push('');
      if (typeof skill.body === 'string' && skill.body.trim()) {
        lines.push(skill.body.trim());
        lines.push('');
      }
    }
  }
  return `${lines.join('\n')}`;
}

/** Same text `rules` writes into AGENTS.md and the IDE instruction files. */
export function agentInstructionText(lock) {
  return ruleText(withUiSkills(lock ?? {}));
}

export function writeAgentRuleFiles(lock, dir) {
  const text = agentInstructionText(lock);
  const targets = [
    path.join(dir, 'AGENTS.md'),
    path.join(dir, '.cursor', 'rules', 'adk-guardrails.mdc'),
    path.join(dir, '.claude', 'CLAUDE.md'),
    path.join(dir, '.github', 'copilot-instructions.md'),
  ];
  for (const target of targets) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return targets;
}

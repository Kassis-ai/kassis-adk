import { describe, expect, it } from 'vitest';
import {
  LIMIT,
  compare,
  countLines,
  isCountedFile,
  validateExemptions,
} from '../../../tools/ci/check-file-size.mjs';

describe('ci:size:files ratchet', () => {
  it('counts raw lines like wc -l', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('a\nb\n')).toBe(2);
    expect(countLines('a\nb')).toBe(2);
  });

  it('counts kit code, not tests, declarations, or built files', () => {
    expect(isCountedFile('packages/addon-cli/src/kit/runCommand.ts')).toBe(true);
    expect(isCountedFile('tools/ci/check-file-size.mjs')).toBe(true);
    expect(isCountedFile('scripts/adk-clean-room.mjs')).toBe(true);
    expect(isCountedFile('templates/kassis-addon/src/server/index.ts')).toBe(true);
    expect(isCountedFile('packages/addon-sdk/dist/index.js')).toBe(false);
    expect(isCountedFile('packages/adk-ui/src/page.test.ts')).toBe(false);
    expect(isCountedFile('packages/addon-api/src/protocol/index.d.ts')).toBe(false);
    expect(isCountedFile('docs/developer/technical/adk/index.md')).toBe(false);
    expect(isCountedFile('__tests__/unit/ci/checkFileSize.test.js')).toBe(false);
  });

  it('passes when nothing grew', () => {
    expect(compare({ 'packages/a.ts': 400 }, { 'packages/a.ts': 400 })).toEqual([]);
  });

  it('fails a new file over the limit', () => {
    const problems = compare({ 'packages/new.ts': LIMIT + 1 }, {});
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/packages\/new\.ts has 301 lines/);
  });

  it('fails a baselined file that grew', () => {
    const problems = compare({ 'packages/a.ts': 410 }, { 'packages/a.ts': 400 });
    expect(problems[0]).toMatch(/grew 400 -> 410/);
  });

  it('asks for the baseline to be lowered when a file shrank or was split', () => {
    expect(compare({ 'packages/a.ts': 350 }, { 'packages/a.ts': 400 })[0]).toMatch(
      /shrank 400 -> 350/
    );
    expect(compare({}, { 'packages/a.ts': 400 })[0]).toMatch(/remove it from the baseline/);
  });

  it('skips exempt files in baseline compare', () => {
    const exemptions = { 'packages/a.ts': { maxLines: 400 } };
    expect(compare({ 'packages/a.ts': 400 }, {}, exemptions)).toEqual([]);
    expect(compare({ 'packages/new.ts': 301 }, {}, exemptions)[0]).toMatch(/packages\/new\.ts has 301/);
  });

  it('fails when an exempt file grows past its cap', () => {
    const file = 'packages/addon-cli/src/kit/cli/kassis-addon.mjs';
    const exemptions = {
      [file]: {
        maxLines: 400,
        category: 'command-dispatch',
        reason: 'argv table',
        reviewed: '2026-12-08',
      },
    };
    const problems = validateExemptions({ [file]: 500 }, {}, exemptions, process.cwd());
    expect(problems[0]).toMatch(/grew past exemption cap/);
  });

  it('fails when an exempt file is still baselined', () => {
    const exemptions = {
      'packages/a.ts': {
        maxLines: 400,
        category: 'type-contract-only',
        reason: 'types only',
        reviewed: '2026-12-08',
      },
    };
    const problems = validateExemptions(
      { 'packages/a.ts': 400 },
      { 'packages/a.ts': 400 },
      exemptions,
      process.cwd()
    );
    expect(problems[0]).toMatch(/still in the baseline/);
  });
});

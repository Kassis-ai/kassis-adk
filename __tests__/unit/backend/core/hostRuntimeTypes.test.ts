import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const cli = path.join(repo, 'tools/adk/kassis-addon.mjs');
const tsc = path.join(repo, 'node_modules/typescript/lib/tsc.js');

describe('host runtime types', () => {
  it('typechecks @kassis/host-sdk in a rung 2 addon', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-host-types-'));
    try {
      const init = spawnSync(
        process.execPath,
        [cli, 'init', '--id=widget', '--publisher=acme', '--rung=2', `--dir=${dir}`],
        { cwd: repo, encoding: 'utf8' }
      );
      expect(init.status, init.stderr).toBe(0);
      fs.writeFileSync(
        path.join(dir, 'src/ui/probe.ts'),
        "import { useAddonTranslation } from '@kassis/host-sdk';\nexport const translate = useAddonTranslation;\n"
      );
      fs.writeFileSync(
        path.join(dir, 'tsconfig.probe.json'),
        `${JSON.stringify(
          {
            compilerOptions: {
              target: 'ES2022',
              module: 'NodeNext',
              moduleResolution: 'NodeNext',
              strict: true,
              skipLibCheck: true,
              noEmit: true,
            },
            files: ['src/ui/host-modules.d.ts', 'src/ui/probe.ts'],
          },
          null,
          2
        )}\n`
      );
      const link = path.join(dir, 'node_modules', '@kassis');
      fs.mkdirSync(link, { recursive: true });
      fs.symlinkSync(path.join(repo, 'packages/addon-api'), path.join(link, 'addon-api'));
      const checked = spawnSync(
        process.execPath,
        [tsc, '-p', 'tsconfig.probe.json', '--pretty', 'false'],
        { cwd: dir, encoding: 'utf8' }
      );
      expect(checked.status, `${checked.stdout}\n${checked.stderr}`).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const cli = path.join(repo, 'tools/adk/kassis-addon.mjs');
const tsc = path.join(repo, 'node_modules/typescript/lib/tsc.js');

// One name per module, including the K0 addon surface (2026-12-16).
const PROBE = [
  "import { useAddonTranslation, useAuth, settingsService } from '@kassis/host-sdk';",
  "import { CountrySelect, SchemaFormRenderer, PartyGroup } from '@kassis/host-sdk';",
  "import { createPageWidget, type PageWidgetDefinition } from '@kassis/host-sdk/studio';",
  "import { DocumentManager, listEntries } from '@kassis/host-sdk/documents';",
  "import { InvestigationWizard, runAiOperation } from '@kassis/host-sdk/caseWorkspace';",
  "import { GroupDetailPanel } from '@kassis/host-sdk/entities';",
  "import { getI18n } from '@kassis/host-sdk/i18n';",
  'export const translate = useAddonTranslation;',
  'const headerName: string | undefined = useAuth().user?.email;',
  'const widget: PageWidgetDefinition = createPageWidget({ type: "t", name: "n", category: "c" });',
  'export const probe = [headerName, widget, settingsService.get("x"), CountrySelect, SchemaFormRenderer];',
  'export const more = [PartyGroup, DocumentManager, listEntries, InvestigationWizard, runAiOperation];',
  'export const last = [GroupDetailPanel, getI18n().t("k")];',
  '',
].join('\n');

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
        PROBE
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

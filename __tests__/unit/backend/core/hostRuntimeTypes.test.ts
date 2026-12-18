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
  "import * as host from '@kassis/host-sdk';",
  "host.Party.listPage('-created_date', 20, { page: 2 }).then(page => page.data.map(row => row.id));",
  '// @ts-expect-error page belongs in options, the first argument is sort',
  'host.Party.listPage(2, 20);',
  "host.Case.create({ title: 'Review' });",
  '// @ts-expect-error a case needs a title',
  'host.Case.create({});',
  "host.useOwnerEmails('case', 1).data?.map(email => email.subject);",
  "host.useEntityTypes({ includeDrafts: true });",
  'host.useApprovalInbox().waiting.map(item => item.subject_id);',
  "host.useEchoDiff({ investigationId: 1 });",
  "host.GraphRiskBadge({ graphId: 'g', fallbackScore: 50 });",
  "host.ShadowMark({ type: 'party', id: 'p' });",
  "host.FlagManager({ isOpen: true, onClose() {}, resourceType: 'case', resourceId: 1 });",
  "host.CaseChatWidget({ caseData: { id: 1 }, onUpdateCaseMessages(messages) { messages.map(m => m.content); } });",
  'host.useToast().toasts.map(record => record.open);',
  '// @ts-expect-error dismiss belongs to the toast handle',
  'host.useToast().toasts[0].dismiss();',
  "host.questionnaireApi.listDomains().then(rows => rows.map(row => row.domain));",
  "const payload = { id: 'a' };",
  'const single: typeof payload | undefined = host.extractEnvelopeData({ data: payload });',
  'const nested: typeof payload | undefined = host.extractEnvelopeData({ data: { success: true, data: payload } });',
  'const raw: typeof payload | undefined = host.extractEnvelopeData(payload);',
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
              skipLibCheck: false,
              paths: { react: [path.join(repo, 'node_modules/@types/react/index.d.ts')] },
              noEmit: true,
            },
            files: ['src/ui/host-modules.d.ts', 'src/ui/probe.ts'],
          },
          null,
          2
        )}\n`
      );
      // Test the declarations that ship, with no filesystem link back into the checkout.
      const api = path.join(repo, 'packages/addon-api');
      const installed = path.join(dir, 'node_modules/@kassis/addon-api');
      const pkg = JSON.parse(fs.readFileSync(path.join(api, 'package.json'), 'utf8'));
      fs.cpSync(path.join(api, 'dist/host'), path.join(installed, 'dist/host'), { recursive: true });
      fs.writeFileSync(path.join(installed, 'package.json'), JSON.stringify({ ...pkg, ...pkg.publishConfig }));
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

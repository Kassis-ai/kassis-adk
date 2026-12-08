/** Adds, removes, and re-checks BRD files for the local page. */
import fs from 'node:fs';
import path from 'node:path';
import type { AdkUiHost, UiBrdReport } from './types.ts';
import { isRecord } from './projectState.ts';

function emptyReport(reason: string): UiBrdReport {
  return { ok: false, reason, issues: [], documents: [] };
}

function forgetOrder(dir: string): void {
  const orderPath = path.join(dir, 'brd', 'order.json');
  if (fs.existsSync(orderPath)) fs.rmSync(orderPath);
}

export function changeBrd(
  dir: string,
  body: Record<string, unknown>,
  host: AdkUiHost
): { status: number; report: UiBrdReport } {
  if (typeof body.remove === 'string') {
    const name = path.basename(body.remove);
    if (name !== body.remove || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
      return { status: 400, report: emptyReport('That file name is not allowed') };
    }
    const full = path.join(dir, 'brd', name);
    if (fs.existsSync(full)) fs.rmSync(full);
    forgetOrder(dir);
    return { status: 200, report: host.inspectBrd(dir) };
  }
  const files = Array.isArray(body.files) ? body.files : [];
  const staged = files.flatMap((item) => {
    if (!isRecord(item) || typeof item.name !== 'string') return [];
    if (typeof item.text === 'string') return [{ name: item.name, bytes: Buffer.from(item.text, 'utf8') }];
    if (typeof item.base64 === 'string') return [{ name: item.name, bytes: Buffer.from(item.base64, 'base64') }];
    return [];
  });
  const report = host.stageBrd(dir, staged);
  if (staged.length > 0) forgetOrder(dir);
  return { status: report.ok ? 200 : 400, report };
}

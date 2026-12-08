/** Host calls the page is allowed to make. Sign and deploy stay on ship. */

export interface UiIssue {
  readonly code: string;
  readonly severity: string;
  readonly message: string;
  readonly fix: string;
  readonly file: string;
  readonly line: number | null;
}

export interface UiResult {
  readonly ok: boolean;
  readonly issues: readonly UiIssue[];
  readonly data: { readonly [key: string]: unknown };
}

export interface UiBrdDocument {
  readonly id: string;
  readonly file: string;
  readonly supersedes: string | null;
  readonly version: string | null;
  readonly date: string | null;
  readonly role: 'base' | 'amendment';
}

export interface UiBrdReport {
  readonly ok: boolean;
  readonly reason: string;
  readonly issues: readonly { code: string; message: string; file: string }[];
  readonly documents: readonly UiBrdDocument[];
}

export interface UiQuestion {
  readonly id: string;
  readonly question: string;
  readonly passage: string;
  readonly documentId: string;
}

export interface AdkUiHost {
  instructionText(dir: string): string;
  stageBrd(dir: string, files: readonly { name: string; bytes: Uint8Array }[]): UiBrdReport;
  confirmBrd(dir: string, ids?: readonly string[]): UiBrdReport;
  inspectBrd(dir: string): UiBrdReport;
  initAddon(dir: string, addonId: string, publisher: string): UiResult;
  orderedBrd(dir: string): { ok: true; documents: { id: string; text: string }[] } | { ok: false; reason: string };
  openQuestions(dir: string, answers: readonly { id: string; answer: string }[]): UiQuestion[];
  reviewQuestions(dir: string, answers: readonly { id: string; answer: string }[]): Array<UiQuestion & { status: 'open' | 'answered' | 'covered' }>;
  chooseRung(statement: string): { rung: string; host: string; facade: string; featureId: string; reason: string };
  callTool(name: string, args: Record<string, unknown>): UiResult;
  buildAccepted(dir: string, addonId: string, publisher: string): UiResult;
  runChecks(dir: string): UiResult;
  ship(dir: string, key: string, instance: string): Promise<UiResult>;
  unpublish(dir: string, instance: string, addonId: string, publisher: string): Promise<UiResult>;
}

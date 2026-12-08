export interface OrderDoc {
  id: string;
  file: string;
  role: string;
}

export interface OrderIssue {
  code: string;
  message: string;
  file: string;
}

export interface Question {
  id: string;
  question: string;
  passage: string;
  status?: 'open' | 'answered' | 'covered';
}

export interface PageModel {
  addonId: string;
  publisher: string;
  tier: number;
  plugged: boolean;
  endpoint: string;
  model: string;
  order: { ok: boolean; reason: string; documents: OrderDoc[]; issues?: OrderIssue[] };
  confirmed: boolean;
  questions: Question[];
  answers: { id: string; parentId?: string; question: string; passage: string; answer: string }[];
  pending: Question | null;
  requirements: string;
  plan: string;
  phase: string;
  checks: { command: string; ok: boolean; issues: { message: string }[] }[];
  scaffolded: boolean;
  shipReady: boolean;
  added: string[];
  note: string;
  error: string;
  instance: string;
  keyPath: string;
  published: boolean;
  folder: string;
  status: 'draft' | 'published' | 'revoked';
  step: number;
  addonsRoot: string;
  addons: { dir: string; addonId: string; publisher: string; status: string; instance: string }[];
  health?: string;
}

export function stepDone(id: string, state: PageModel): boolean {
  if (id === 'addon') return state.addonId !== '';
  if (id === 'documents') return state.confirmed;
  if (id === 'questions') return state.confirmed && (state.phase === 'drafted' || state.phase === 'accepted' || state.phase === 'built');
  if (id === 'plan') return state.phase === 'accepted' || state.phase === 'built';
  if (id === 'checks') return state.shipReady;
  return state.published;
}

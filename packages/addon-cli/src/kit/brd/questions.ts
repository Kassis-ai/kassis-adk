/**
 * Skill questions the documents do not already answer.
 * A stored answer closes that question. A Must row waits until none are open.
 */

export interface BrdQuestion {
  readonly id: string;
  readonly question: string;
  readonly passage: string;
  readonly documentId: string;
}

export const BRD_QUESTIONS = [
  { id: 'data', question: 'Where does this data live today, and who owns it?' },
  { id: 'keep', question: 'What must be kept, for how long, and what is only temporary?' },
  { id: 'decision', question: 'What can a person reject, and what happens to the business result?' },
  { id: 'outside', question: 'Which system outside Kassis sends or receives this data?' },
] as const;

const PATTERNS: Record<string, RegExp | null> = {
  data: /\b(data lives|lives today|stored in|system of record|who owns)\b/i,
  keep: /\b(kept for|retention|only temporary|temporary|not stored|no database)\b/i,
  decision: /\b(reject|rejection|refus|failure path|on failure)\b/i,
  outside: null,
};

function outsideAnswered(corpus: string): boolean {
  if (/\b(no outside system|no external system|outside system|egress host|kassis login|authenticated via kassis)\b/i.test(corpus)) return true;
  if (/https?:\/\//i.test(corpus)) return true;
  return /\b[A-Z][a-z]+[A-Z][A-Za-z0-9]*\b/.test(corpus);
}

function sentences(text: string): string[] {
  const parts = text
    .split(/\n+|(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^(?:document\s+)?id\s*:/i.test(part) && !part.startsWith('#'));
  if (parts.length > 0) return parts;
  const trimmed = text.trim();
  return trimmed ? [trimmed] : [];
}

function passageFrom(text: string): string {
  const sentence = sentences(text).find((part) => {
    const plain = part.replace(/^#+\s*/, '').trim();
    return plain.length >= 20 && /[.!?]/.test(plain) && !/^business requirements document$/i.test(plain);
  }) ?? '';
  if (sentence.length <= 240) return sentence;
  return `${sentence.slice(0, 237).trimEnd()}...`;
}

export type BrdQuestionStatus = 'open' | 'answered' | 'covered';

export interface ListedBrdQuestion extends BrdQuestion {
  readonly status: BrdQuestionStatus;
}

function questionStatus(
  id: string,
  corpus: string,
  answered: ReadonlySet<string>,
  documentCount: number
): BrdQuestionStatus {
  if (answered.has(id)) return 'answered';
  if (id === 'outside' && outsideAnswered(corpus)) return 'covered';
  if (id === 'replaces' && (documentCount < 2 || /supersedes|replaces/i.test(corpus))) return 'covered';
  const pattern = PATTERNS[id];
  if (pattern && pattern.test(corpus)) return 'covered';
  return 'open';
}

export function listBrdQuestions(
  documents: readonly { id: string; text: string }[],
  answers: readonly { id: string; answer: string }[]
): ListedBrdQuestion[] {
  if (documents.length === 0) return [];
  const corpus = documents.map((doc) => doc.text).join('\n');
  const answered = new Set(answers.filter((item) => item.answer.trim().length > 0).map((item) => item.id));
  const first = documents[0];
  const later = documents[1] ?? first;
  if (!first || !later) return [];
  return BRD_QUESTIONS.map((item) => ({
    id: item.id,
    question: item.question,
    passage: passageFrom(item.id === 'replaces' ? later.text : first.text),
    documentId: item.id === 'replaces' ? later.id : first.id,
    status: questionStatus(item.id, corpus, answered, documents.length),
  }));
}

export function openBrdQuestions(
  documents: readonly { id: string; text: string }[],
  answers: readonly { id: string; answer: string }[]
): BrdQuestion[] {
  if (documents.length === 0) return [];
  const corpus = documents.map((doc) => doc.text).join('\n');
  const answered = new Set(
    answers.filter((item) => item.answer.trim().length > 0).map((item) => item.id)
  );
  const first = documents[0];
  const later = documents[1] ?? first;
  if (!first || !later) return [];
  const open: BrdQuestion[] = [];
  for (const item of BRD_QUESTIONS) {
    if (answered.has(item.id)) continue;
    if (item.id === 'outside') {
      if (outsideAnswered(corpus)) continue;
      open.push({
        id: item.id,
        question: item.question,
        passage: passageFrom(first.text),
        documentId: first.id,
      });
      continue;
    }
    if (item.id === 'replaces') {
      if (documents.length < 2 || /supersedes|replaces/i.test(corpus)) continue;
      open.push({
        id: item.id,
        question: item.question,
        passage: passageFrom(later.text),
        documentId: later.id,
      });
      continue;
    }
    const pattern = PATTERNS[item.id];
    if (pattern && pattern.test(corpus)) continue;
    open.push({
      id: item.id,
      question: item.question,
      passage: passageFrom(first.text),
      documentId: first.id,
    });
  }
  return open;
}

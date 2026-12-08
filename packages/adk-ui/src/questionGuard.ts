/** Refuses a repeated question or one that asks the user to explain Kassis. */

export function platformQuestion(question: string): boolean {
  return /\b(kassis permission|existing permission|permission model|new screen|host\/domain|exact host|kassis login|must, should, or could|later document)\b/i.test(question);
}

export function sameQuestion(left: string, right: string): boolean {
  const normalize = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return normalize(left) === normalize(right);
}

export function askRefusal(
  question: string,
  questionId: string,
  parentId: string,
  followParent: string,
  existing: readonly { id: string; question: string }[]
): string {
  if (/\b(accept|approve)\b/i.test(question)) return 'Do not ask the user to accept or approve. The end user clicks Accept plan once.';
  if (platformQuestion(question)) return 'Do not ask how Kassis works. Permissions, screens, login, and case storage are already in Kassis. Ask about the business or where the data lives.';
  if (followParent && parentId !== followParent) return `A follow-up must set parentId to ${followParent}, or stop.`;
  if (existing.some((item) => item.id === questionId || sameQuestion(item.question, question))) return 'That question is already on the page.';
  return '';
}

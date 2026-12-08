import { AnswerForm } from './pageChrome.tsx';
import type { PageModel } from './pageModel.ts';
import { platformQuestion, sameQuestion } from './questionGuard.ts';

interface ThreadItem {
  id: string;
  parentId: string;
  question: string;
  passage: string;
  answer: string;
}

function quote(passage: string): string {
  return passage.length >= 40 && /[.!?]/.test(passage) ? passage : '';
}

function threadItems(state: PageModel): ThreadItem[] {
  const byId = new Map<string, ThreadItem>();
  for (const question of state.questions) {
    if (question.status === 'covered' || platformQuestion(question.question)) continue;
    byId.set(question.id, { id: question.id, parentId: '', question: question.question, passage: quote(question.passage), answer: '' });
  }
  for (const answer of state.answers) {
    if (!answer.answer && platformQuestion(answer.question)) continue;
    const same = [...byId.values()].find((item) => item.id !== answer.id && sameQuestion(item.question, answer.question));
    if (same) {
      if (answer.answer && !same.answer) byId.set(same.id, { ...same, answer: answer.answer });
      continue;
    }
    const previous = byId.get(answer.id);
    byId.set(answer.id, {
      id: answer.id,
      parentId: answer.parentId || previous?.parentId || '',
      question: answer.question || previous?.question || '',
      passage: quote(answer.passage) || previous?.passage || '',
      answer: answer.answer || previous?.answer || '',
    });
  }
  return [...byId.values()];
}

function Question({ item, onAnswer }: { item: ThreadItem; onAnswer: (id: string, answer: string) => Promise<void> }) {
  return (
    <>
      <p>{item.question}</p>
      {item.passage ? <blockquote>{item.passage}</blockquote> : null}
      {item.answer ? <p className="reply">{item.answer}</p> : <AnswerForm id={item.id} onAnswer={onAnswer} />}
    </>
  );
}

export function QuestionThread({
  state,
  onAnswer,
}: {
  state: PageModel;
  onAnswer: (id: string, answer: string) => Promise<void>;
}) {
  const all = threadItems(state);
  const roots = all.filter((item) => !item.parentId || !all.some((parent) => parent.id === item.parentId));
  if (roots.length === 0) return <p className="hint">The documents already cover the business questions.</p>;
  return (
    <div className="thread">
      {roots.map((item) => (
        <article key={item.id} className="bubble">
          <Question item={item} onAnswer={onAnswer} />
          {all.filter((child) => child.parentId === item.id).map((child) => (
            <article key={child.id} className="bubble follow">
              <Question item={child} onAnswer={onAnswer} />
            </article>
          ))}
        </article>
      ))}
    </div>
  );
}

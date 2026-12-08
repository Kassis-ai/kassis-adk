import { useState, type ReactNode } from 'react';

export function Grip() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="5" cy="4" r="1.2" fill="currentColor" />
      <circle cx="11" cy="4" r="1.2" fill="currentColor" />
      <circle cx="5" cy="8" r="1.2" fill="currentColor" />
      <circle cx="11" cy="8" r="1.2" fill="currentColor" />
      <circle cx="5" cy="12" r="1.2" fill="currentColor" />
      <circle cx="11" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function BinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.2 4.6h9.6M6.2 4.6V3.2h3.6v1.4M4.5 4.6l.55 8.1h6l.55-8.1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="inner">{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint: ReactNode; children: ReactNode }) {
  return (
    <label>
      <span>{label}</span>
      {children}
      <span className="hint">{hint}</span>
    </label>
  );
}

export function AnswerForm({ id, onAnswer }: { id: string; onAnswer: (id: string, answer: string) => Promise<void> }) {
  const [answer, setAnswer] = useState('');
  const [waiting, setWaiting] = useState(false);
  return (
    <form
      className="answer-row"
      onSubmit={(event) => {
        event.preventDefault();
        setWaiting(true);
        void onAnswer(id, answer).finally(() => setWaiting(false));
      }}
    >
      <input aria-label="Your answer" value={answer} disabled={waiting} onChange={(event) => setAnswer(event.target.value)} />
      <button type="submit" disabled={waiting || answer.trim() === ''}>Answer</button>
      {waiting ? <span className="hint">Waiting for the agent…</span> : null}
    </form>
  );
}

export function StepNav({
  steps,
  current,
  onPick,
}: {
  steps: { id: string; label: string; done: boolean }[];
  current: number;
  onPick: (index: number) => void;
}) {
  return (
    <nav className="steps" aria-label="Addon steps">
      {steps.map((step, index) => {
        const active = index === current;
        const mark = active ? 'current' : step.done ? 'complete' : 'incomplete';
        const status = mark === 'current' ? 'Current' : mark === 'complete' ? 'Complete' : 'Incomplete';
        return (
          <button
            key={step.id}
            type="button"
            className="step-tab"
            aria-current={active ? 'step' : undefined}
            aria-label={`${step.label} ${status}`}
            onClick={() => onPick(index)}
          >
            <span className={`dot ${mark}`}>{mark === 'complete' ? '✓' : index + 1}</span>
            <span className="name">{step.label}</span>
            <span className="status">{status}</span>
          </button>
        );
      })}
    </nav>
  );
}

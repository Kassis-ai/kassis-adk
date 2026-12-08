import { useState } from 'react';
import { Field } from './pageChrome.tsx';
import type { PageModel } from './pageModel.ts';

export function SettingsPage({
  state,
  endpoint,
  setEndpoint,
  model,
  setModel,
  agentKey,
  setAgentKey,
  post,
}: {
  state: PageModel;
  endpoint: string;
  setEndpoint: (value: string) => void;
  model: string;
  setModel: (value: string) => void;
  agentKey: string;
  setAgentKey: (value: string) => void;
  post: (url: string, body?: unknown, label?: string) => Promise<boolean>;
}) {
  const [root, setRoot] = useState(state.addonsRoot || '');
  return (
    <section className="panel">
      <h2>Settings</h2>
      <p className="lead">The addons path and the agent are saved once. Every addon uses them. The agent key stays in your home folder.</p>
      <div className="inner">
        <Field label="Addons path" hint="New addons are folders inside this path. Each folder gets the Kassis packages.">
          <input value={root} onChange={(event) => setRoot(event.target.value)} />
        </Field>
        <div className="actions"><button type="button" disabled={root.trim() === state.addonsRoot} onClick={() => void post('/api/settings', { addonsRoot: root.trim() })}>Save path</button></div>
      </div>
      <div className="inner">
        <Field label="Agent endpoint" hint={<>OpenAI is <code>https://api.openai.com/v1/chat/completions</code>.</>}>
          <input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} placeholder="https://api.openai.com/v1/chat/completions" />
        </Field>
        <Field label="Model" hint={<>Luna is <code>gpt-6-luna</code>. GPT-6.2 is <code>gpt-6.2-sol</code> or <code>gpt-6.2-astra</code>.</>}>
          <input value={model} onChange={(event) => setModel(event.target.value)} placeholder="gpt-6-luna" />
        </Field>
        <Field label="Agent key" hint="Leave this blank to keep the key already saved.">
          <input type="password" value={agentKey} onChange={(event) => setAgentKey(event.target.value)} />
        </Field>
        <div className="actions">
          <button type="button" disabled={model.trim() === '' || endpoint.trim() === '' || (!state.plugged && agentKey === '')} onClick={() => void post('/api/agent', { endpoint, key: agentKey, model: model.trim() }).then((ok) => { if (ok) setAgentKey(''); })}>Save agent</button>
          <button type="button" className="ghost" disabled={!state.plugged} onClick={() => void post('/api/agent/health', {}, 'Checking the agent…')}>Check health</button>
        </div>
        <p className="note">{state.plugged ? `Saved agent uses ${state.model}.` : 'No agent saved.'}{state.health ? ` ${state.health}` : ''}</p>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { MarkdownPreview } from './markdownPreview.tsx';
import { BinIcon, Card, Field, Grip } from './pageChrome.tsx';
import { QuestionThread } from './questionThread.tsx';
import type { PageModel } from './pageModel.ts';

const RUNGS = ['configuration', 'extension-point', 'facade', 'own-code', 'gap'];

export interface StepActions {
  state: PageModel;
  addonId: string;
  setAddonId: (value: string) => void;
  publisher: string;
  setPublisher: (value: string) => void;
  endpoint: string;
  setEndpoint: (value: string) => void;
  model: string;
  setModel: (value: string) => void;
  agentKey: string;
  setAgentKey: (value: string) => void;
  paste: string;
  setPaste: (value: string) => void;
  instance: string;
  setInstance: (value: string) => void;
  keyPath: string;
  setKeyPath: (value: string) => void;
  orderIds: string[];
  reorder: (fromId: string, toId: string) => void;
  post: (url: string, body?: unknown, label?: string) => Promise<boolean>;
  onFiles: (list: readonly File[]) => Promise<void>;
}

function rowsOf(plan: string): { id: string; rung: string }[] {
  const rows: { id: string; rung: string }[] = [];
  for (const match of plan.matchAll(/^\|\s*(FR-\d+|NFR-\d+)\s*\|\s*([a-z-]+)\s*\|/gm)) {
    if (match[1] && match[2]) rows.push({ id: match[1], rung: match[2] });
  }
  return rows;
}

function AddonStep({ actions }: { actions: StepActions }) {
  return (
    <Card>
      <Field label="Addon id" hint={<>Choose a short name in lowercase with hyphens, such as <code>score-gate</code>. You invent it. After the addon exists, the same value is <code>id</code> in <code>manifest.json</code>. If this folder already has a manifest, copy <code>id</code> from there. When the publisher is not <code>kassis</code>, the kit adds the publisher in front, so publisher <code>acme</code> and id <code>score</code> become <code>acme-score</code>.</>}>
        <input value={actions.addonId} onChange={(event) => actions.setAddonId(event.target.value)} placeholder="score-gate" />
      </Field>
      <Field label="Publisher" hint={<>Your publisher id, in lowercase. Use <code>kassis</code> only when Kassis publishes the addon. A client uses their own id, such as <code>acme</code>. Use that same id when you create the signing key.</>}>
        <input value={actions.publisher} onChange={(event) => actions.setPublisher(event.target.value)} placeholder="acme" />
      </Field>
      <p className="hint">Tier {actions.state.tier}. You do not choose this. Client addons are tier 2. Saving a new id creates the folder under the addons path in Settings.</p>
      {actions.state.addonId ? <p className="note">{actions.state.published ? 'Published. Reopen this folder to continue.' : 'Saved on this computer. Reopen this folder to continue.'}</p> : null}
      <div className="actions">
        <button
          type="button"
          disabled={actions.addonId === actions.state.addonId && actions.publisher === (actions.state.publisher || 'kassis')}
          onClick={() => void actions.post(actions.addonId === actions.state.addonId ? '/api/project' : '/api/addon/use', { addonId: actions.addonId, publisher: actions.publisher }, actions.addonId === actions.state.addonId ? '' : 'Creating the addon folder…')}
        >Save addon</button>
      </div>
    </Card>
  );
}

function chosenFiles(list: FileList | null): File[] {
  return list ? Array.from(list) : [];
}

function DocumentsStep({ actions }: { actions: StepActions }) {
  const [sentPaste, setSentPaste] = useState('');
  const [over, setOver] = useState('');
  const docs = new Map(actions.state.order.documents.map((doc) => [doc.id, doc]));
  const seen = new Set(actions.state.order.documents.map((doc) => doc.file));
  const extras = (actions.state.order.issues ?? []).filter((issue) => {
    if (!issue.file || seen.has(issue.file)) return false;
    seen.add(issue.file);
    return true;
  });
  const savedOrder = actions.state.order.documents.map((doc) => doc.id).join('|');
  const orderChanged = !actions.state.confirmed || savedOrder !== actions.orderIds.join('|');
  return (
    <>
      <Card>
        <label
          className="drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void actions.onFiles(chosenFiles(event.dataTransfer.files));
          }}
        >Drop BRD files
          <span className="hint">Markdown, text, PDF, or Word (<code>.docx</code>). Drop files here or choose them. A scanned PDF is read from the page image. The first read can take a few seconds.</span>
          <input aria-label="Drop BRD files" type="file" multiple accept=".md,.txt,.pdf,.docx" onChange={(event) => { const files = chosenFiles(event.target.files); event.target.value = ''; void actions.onFiles(files); }} />
        </label>
      </Card>
      <Card>
        <Field label="Paste markdown" hint="Use this when the requirement is not a file yet. It is saved as pasted.md.">
          <textarea value={actions.paste} onChange={(event) => actions.setPaste(event.target.value)} />
        </Field>
        <div className="actions">
          <button type="button" disabled={actions.paste.trim() === '' || actions.paste === sentPaste} onClick={() => void actions.post('/api/files', { files: [{ name: 'pasted.md', text: actions.paste }] }).then((ok) => { if (ok) setSentPaste(actions.paste); })}>Add markdown</button>
        </div>
      </Card>
      <Card>
        <p className="hint">The base is the document nothing else replaces. Drag a file to change its place, then confirm. Confirm writes <code>brd/order.json</code>. The agent reads that order and no other.</p>
        {actions.state.order.reason && actions.state.order.reason !== 'no documents' ? <p className="error">{actions.state.order.reason}</p> : null}
        <ul>
          {actions.orderIds.map((id) => {
            const doc = docs.get(id);
            const file = doc?.file ?? id;
            return (
              <li
                key={id}
                className={over === id ? 'doc over' : 'doc'}
                onDragOver={(event) => { event.preventDefault(); setOver(id); }}
                onDragLeave={() => setOver('')}
                onDrop={(event) => { event.preventDefault(); setOver(''); actions.reorder(event.dataTransfer.getData('text/plain'), id); }}
              >
                <button type="button" className="handle" draggable aria-label={`Reorder ${file}`} onDragStart={(event) => { event.dataTransfer.setData('text/plain', id); event.dataTransfer.effectAllowed = 'move'; }}>
                  <Grip />
                </button>
                <span className="name">{file} {doc ? <span className="role">{doc.role}</span> : null}</span>
                <button type="button" className="bin" aria-label={`Remove ${file}`} onClick={() => void actions.post('/api/files', { remove: file })}><BinIcon /></button>
              </li>
            );
          })}
          {extras.map((issue) => (
            <li key={issue.file} className="doc">
              <span className="name">{issue.file}</span>
              <button type="button" className="bin" aria-label={`Remove ${issue.file}`} onClick={() => void actions.post('/api/files', { remove: issue.file })}><BinIcon /></button>
            </li>
          ))}
        </ul>
        <div className="actions"><button type="button" disabled={!actions.state.order.ok || !orderChanged} onClick={() => void actions.post('/api/order', { ids: actions.orderIds })}>Confirm order</button></div>
      </Card>
    </>
  );
}

function QuestionsStep({ actions }: { actions: StepActions }) {
  const [asking, setAsking] = useState(false);
  return (
    <Card>
      <div className="actions">
        <button type="button" disabled={asking || !actions.state.confirmed || !actions.state.plugged} onClick={() => { setAsking(true); void actions.post('/api/session', {}, '').finally(() => setAsking(false)); }}>Ask the agent</button>
        {asking ? <span className="hint">Waiting for the agent…</span> : null}
      </div>
      <QuestionThread state={actions.state} onAnswer={async (id, answer) => { await actions.post('/api/answer', { id, answer }, ''); }} />
    </Card>
  );
}

function PlanStep({ actions }: { actions: StepActions }) {
  const [accepting, setAccepting] = useState(false);
  const accepted = actions.state.phase === 'accepted' || actions.state.phase === 'built';
  return (
    <Card>
      {actions.state.requirements ? <MarkdownPreview name="REQUIREMENTS.md" source={actions.state.requirements} /> : <p className="hint">The agent writes REQUIREMENTS.md after you answer.</p>}
      {actions.state.plan ? <MarkdownPreview name="PLAN.md" source={actions.state.plan} /> : null}
      {rowsOf(actions.state.plan).map((row) => (
        <Field key={row.id} label={row.id} hint="configuration is lowest. own-code means this addon owns a table, screen, call, or job. gap means the kit cannot do it.">
          <select value={row.rung} onChange={(event) => void actions.post('/api/plan/rung', { id: row.id, rung: event.target.value })}>
            {RUNGS.map((rung) => <option key={rung} value={rung}>{rung}</option>)}
          </select>
        </Field>
      ))}
      <div className="actions">
        <button
          type="button"
          disabled={accepting || accepted || actions.state.phase === 'intake' || actions.state.phase === 'ordered' || actions.state.phase === 'waiting'}
          onClick={() => { setAccepting(true); void actions.post('/api/plan/accept', {}, '').finally(() => setAccepting(false)); }}
        >Accept plan</button>
        {accepting ? <span className="hint">Accepting the plan…</span> : null}
        {accepted && !accepting ? <span className="accepted"><span className="mark">✓</span> Accepted</span> : null}
      </div>
      <p className="hint">Accept plan is the only approval, and it happens once. It builds facade, extension-point, and own-code rows, reusing Kassis facades and guardrails. A gap row is not built; it is written to GAPS.md.</p>
      {actions.state.phase === 'built' && !actions.state.scaffolded ? <p className="note">Nothing was scaffolded. The plan had no facade, extension-point, or own-code row the kit could read. Gap rows stay in GAPS.md. Configuration rows stay as Kassis setup.</p> : null}
    </Card>
  );
}

function ChecksStep({ actions }: { actions: StepActions }) {
  const [running, setRunning] = useState(false);
  const failed = actions.state.checks.some((check) => !check.ok);
  return (
    <Card>
      <ul>
        {actions.state.checks.map((check) => (
          <li key={check.command}>
            <span className={check.ok ? 'ok' : 'fail'}>{check.command} {check.ok ? 'passed' : 'failed'}</span>
            {check.issues.length > 0 ? ` ${check.issues.map((item) => item.message).join(' ')}` : ''}
          </li>
        ))}
      </ul>
      {actions.state.checks.length === 0 ? <p className="hint">Nothing has been checked yet.</p> : null}
      {failed ? (
        <div className="actions">
          <button type="button" disabled={running} onClick={() => { setRunning(true); void actions.post('/api/checks', {}, '').finally(() => setRunning(false)); }}>Run checks</button>
          {running ? <span className="hint">Running checks…</span> : null}
        </div>
      ) : null}
      {actions.state.added.length > 0 ? <pre>{actions.state.added.join('\n')}</pre> : null}
      {actions.state.note ? <p className="note">{actions.state.note}</p> : null}
    </Card>
  );
}

function ShipStep({ actions }: { actions: StepActions }) {
  return (
    <Card>
      <Field label="Instance URL" hint={<>The address of your Kassis site, the same one you open in the browser, such as <code>https://kassis.example.com</code>.</>}>
        <input value={actions.instance} onChange={(event) => actions.setInstance(event.target.value)} onBlur={() => void actions.post('/api/config', { instance: actions.instance, keyPath: actions.keyPath }, '')} placeholder="https://kassis.example.com" />
      </Field>
      <Field label="Publisher key path" hint={<>The private key file, and it must sit outside this folder. Create it with <code>kassis-addon keys generate --publisher</code> and your publisher id. The command prints the path. The file is in your home folder under <code>.kassis/keys/</code>, and its name is the fingerprint ending in <code>.key</code>. Paste that full path.</>}>
        <input value={actions.keyPath} onChange={(event) => actions.setKeyPath(event.target.value)} onBlur={() => void actions.post('/api/config', { instance: actions.instance, keyPath: actions.keyPath }, '')} placeholder="C:\Users\You\.kassis\keys\….key" />
      </Field>
      <p className="hint">There is no token file. Open the Kassis site, go to <code>/settings/mcp</code>, tick the write option, and create a key. Copy the <code>KASSIS_PLUGIN_API_KEY</code> value from that box. It is shown once. Stop this page, set <code>KASSIS_ADK_TOKEN</code> to that value in the same terminal, and start the page again. The account must be an administrator. The key is not typed on this form.</p>
      <p className="note">{actions.state.published ? 'Published to the instance.' : 'Not published.'}</p>
      <div className="actions">
        <button type="button" disabled={!actions.state.shipReady || (actions.state.published && actions.instance === actions.state.instance && actions.keyPath === actions.state.keyPath)} onClick={() => void actions.post('/api/ship', { key: actions.keyPath, instance: actions.instance })}>Ship</button>
        {actions.state.published ? <button type="button" className="danger" onClick={() => void actions.post('/api/unpublish', { instance: actions.instance })}>Unpublish</button> : null}
      </div>
    </Card>
  );
}

export function StepBody({ id, actions }: { id: string; actions: StepActions }) {
  if (id === 'addon') return <AddonStep actions={actions} />;
  if (id === 'documents') return <DocumentsStep actions={actions} />;
  if (id === 'questions') return <QuestionsStep actions={actions} />;
  if (id === 'plan') return <PlanStep actions={actions} />;
  if (id === 'checks') return <ChecksStep actions={actions} />;
  return <ShipStep actions={actions} />;
}

import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AddonList, StatusPill } from './pageList.tsx';
import { SettingsPage } from './pageSections.tsx';
import { StepNav } from './pageChrome.tsx';
import { stepDone, type PageModel } from './pageModel.ts';
import { StepBody, type StepActions } from './pageSteps.tsx';

const STEPS = [
  { id: 'addon', label: 'Addon', title: 'Name the addon', lead: 'Create addon makes a new folder under the addons path in Settings and installs the Kassis packages there.' },
  { id: 'documents', label: 'Documents', title: 'Add the business requirements', lead: 'Add the documents in the order the agent should read them. Each file is kept unchanged under brd/.' },
  { id: 'questions', label: 'Questions', title: 'Answer what the documents leave out', lead: 'These questions are about the business and where the data comes from. Kassis already knows permissions, screens, login, and cases. Answer any of them. A follow-up appears under the question it continues.' },
  { id: 'plan', label: 'Plan', title: 'Read the plan, then accept it', lead: 'REQUIREMENTS.md is what the addon must do. PLAN.md gives each row one rung: configuration, extension-point, facade, own-code, or gap. Change a rung if you disagree. Accept is what lets the kit create source. A plan that is only configuration and gap creates none.' },
  { id: 'checks', label: 'Checks', title: 'Read the package result', lead: 'After you accept, the kit runs check, conformance, test, and requirements. This is that result. New files are listed under it.' },
  { id: 'ship', label: 'Ship', title: 'Send it to Kassis', lead: 'Ship stays off until the checks are green. Only you can press it. The agent cannot.' },
];

function AdkPage() {
  const [state, setState] = useState<PageModel | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [step, setStep] = useState(0);
  const [orderIds, setOrderIds] = useState<string[]>([]);
  const [addonId, setAddonId] = useState('');
  const [publisher, setPublisher] = useState('kassis');
  const [endpoint, setEndpoint] = useState('');
  const [model, setModel] = useState('');
  const [agentKey, setAgentKey] = useState('');
  const [paste, setPaste] = useState('');
  const [instance, setInstance] = useState('');
  const [keyPath, setKeyPath] = useState('');
  const [section, setSection] = useState<'settings' | 'create' | 'addons'>('addons');
  const placed = useRef(false);

  async function load(): Promise<void> {
    const response = await fetch('/api/state');
    const body = (await response.json()) as PageModel;
    setState(body);
    setAddonId(body.addonId);
    setPublisher(body.publisher || 'kassis');
    setEndpoint(body.endpoint);
    setModel(body.model === 'addon-agent' ? '' : body.model);
    setInstance(body.instance || '');
    setKeyPath(body.keyPath || '');
    if (!placed.current) {
      placed.current = true;
      if (typeof body.step === 'number' && body.step > 0) {
        setStep(Math.min(body.step, STEPS.length - 1));
      } else {
        const index = STEPS.findIndex((item) => !stepDone(item.id, body));
        setStep(index < 0 ? STEPS.length - 1 : index);
      }
    }
    if (body.error) setError(body.error);
  }

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- the first paint reads state from the local server
    void load();
  }, []);

  const orderKey = state ? state.order.documents.map((doc) => doc.id).join('|') : '';
  const [seenOrderKey, setSeenOrderKey] = useState('');
  if (orderKey !== seenOrderKey) {
    setSeenOrderKey(orderKey);
    setOrderIds(orderKey.length === 0 ? [] : orderKey.split('|'));
  }

  function choose(index: number): void {
    const next = Math.max(0, Math.min(STEPS.length - 1, index));
    placed.current = true;
    setStep(next);
    void post('/api/config', { step: next }, '');
  }

  async function post(url: string, body?: unknown, label = 'Working…'): Promise<boolean> {
    setError('');
    if (label) setBusy(label);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      const payload = (await response.json()) as PageModel & { error?: string };
      if (payload.phase) {
        setState(payload);
        if (url === '/api/addon/new' || url === '/api/addon/open' || url === '/api/addon/use' || url === '/api/addon/reset') {
          setAddonId(payload.addonId);
          setPublisher(payload.publisher || 'kassis');
          setInstance(payload.instance || '');
          setKeyPath(payload.keyPath || '');
          setPaste('');
          setStep(Math.min(typeof payload.step === 'number' ? payload.step : 0, STEPS.length - 1));
          placed.current = true;
          setSection('create');
        }
      }
      if (!payload.phase && url.startsWith('/api/addon/')) {
        const again = await fetch('/api/state');
        const next = (await again.json()) as PageModel;
        if (next.phase) setState(next);
      }
      if (!response.ok || payload.error) {
        setError(payload.error || 'The page could not do that');
        return false;
      }
      return true;
    } finally {
      setBusy('');
    }
  }

  function reorder(fromId: string, toId: string): void {
    if (!fromId || fromId === toId) return;
    const next = orderIds.filter((id) => id !== fromId);
    const index = next.indexOf(toId);
    if (index < 0) return;
    next.splice(index, 0, fromId);
    setOrderIds(next);
  }

  async function onFiles(list: readonly File[]): Promise<void> {
    if (list.length === 0) return;
    const files = [];
    for (const file of list) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      for (let index = 0; index < bytes.length; index += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
      }
      files.push({ name: file.name, base64: btoa(binary) });
    }
    await post('/api/files', { files }, 'Reading the documents…');
  }

  if (!state) return <main className="shell"><p className="lead">Loading…</p></main>;
  const current = STEPS[step] ?? STEPS[0];
  if (!current) return null;
  const fileError = state.order.reason;
  const banner = current.id === 'documents' ? '' : error && error !== fileError ? error : '';
  const actions: StepActions = {
    state, addonId, setAddonId, publisher, setPublisher, endpoint, setEndpoint, model, setModel, agentKey, setAgentKey,
    paste, setPaste, instance, setInstance, keyPath, setKeyPath, orderIds, reorder, post, onFiles,
  };

  return (
    <main className="shell">
      <header className="brand">
        <img src="/assets/logo.png" alt="ADK Kassis" />
        <p>Turn the business documents for one addon into a plan, then ship that addon to your Kassis instance.</p>
      </header>
      <div className="workspace">
        <div className="who">
          <div>
            <strong>{state.addonId || 'No addon open'}</strong>
            {state.addonId ? <StatusPill status={state.status} /> : null}
          </div>
          {state.addonId ? <span>{state.folder}</span> : null}
        </div>
        <div className="actions">
          <button type="button" className={section === 'settings' ? '' : 'ghost'} onClick={() => setSection('settings')}>Settings</button>
          <button type="button" className={section === 'create' ? '' : 'ghost'} onClick={() => void post('/api/addon/reset', {}, 'Starting a new addon…')}>Create New Addon</button>
          <button type="button" className={section === 'addons' ? '' : 'ghost'} onClick={() => setSection('addons')}>Addons List</button>
        </div>
      </div>
      {section === 'settings' ? <SettingsPage state={state} endpoint={endpoint} setEndpoint={setEndpoint} model={model} setModel={setModel} agentKey={agentKey} setAgentKey={setAgentKey} post={post} /> : null}
      {section === 'addons' ? <AddonList state={state} post={post} error={error} onOpen={() => setSection('create')} /> : null}
      {section === 'create' ? (
        <>
          <StepNav
            current={step}
            onPick={choose}
            steps={STEPS.map((item) => ({ id: item.id, label: item.label, done: stepDone(item.id, state) }))}
          />
          <section className="panel" aria-labelledby="step-title">
            <h2 id="step-title">{current.title}</h2>
            <p className="lead">{current.lead}</p>
            {busy ? <p className="note">{busy}</p> : null}
            {banner ? <p className="error">{banner}</p> : null}
            <StepBody id={current.id} actions={actions} />
          </section>
          <div className="footer">
            <button type="button" className="ghost" disabled={step === 0} onClick={() => choose(step - 1)}>Back</button>
            {step < STEPS.length - 1 ? <button type="button" className="ghost" onClick={() => choose(step + 1)}>Next</button> : <span />}
          </div>
        </>
      ) : null}
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<AdkPage />);

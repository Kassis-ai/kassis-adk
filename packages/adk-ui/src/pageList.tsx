import { useEffect, useState } from 'react';
import { BinIcon } from './pageChrome.tsx';
import type { PageModel } from './pageModel.ts';

function label(status: string): string {
  if (status === 'published') return 'Published';
  if (status === 'revoked') return 'Unpublished';
  return 'Draft';
}

export function StatusPill({ status }: { status: string }) {
  const kind = status === 'published' || status === 'revoked' ? status : 'draft';
  return <span className={`pill ${kind}`}>{label(status)}</span>;
}

export function AddonList({
  state,
  post,
  error,
  onOpen,
}: {
  state: PageModel;
  post: (url: string, body?: unknown, label?: string) => Promise<boolean>;
  error: string;
  onOpen: () => void;
}) {
  const [pending, setPending] = useState<{ dir: string; addonId: string } | null>(null);
  const addons = state.addons ?? [];
  useEffect(() => {
    if (!pending) return undefined;
    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') setPending(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending]);
  return (
    <section className="panel">
      <h2>Addons</h2>
      <p className="lead">Draft opens in the steps. Published can be unpublished or set back to draft. Only a draft can be deleted.</p>
      {error && !pending ? <p className="error">{error}</p> : null}
      {addons.length === 0 ? <p className="hint">No addons yet. Create one to start.</p> : (
        <ul className="addon-list">
          {addons.map((item) => {
            const draft = item.status !== 'published' && item.status !== 'revoked';
            const unpublished = item.status === 'revoked';
            return (
              <li key={item.dir} className="addon-row">
                {draft || unpublished ? (
                  <button type="button" className="row-name" onClick={() => void post('/api/addon/open', { dir: item.dir }, 'Opening the addon…').then((ok) => { if (ok) onOpen(); })}>
                    <strong>{item.addonId}</strong>
                    <span>{item.publisher}</span>
                  </button>
                ) : (
                  <div className="row-name">
                    <strong>{item.addonId}</strong>
                    <span>{item.publisher}</span>
                  </div>
                )}
                <StatusPill status={item.status} />
                {item.status === 'published' ? (
                  <div className="actions">
                    <button type="button" className="ghost" onClick={() => void post('/api/addon/revoke', { dir: item.dir }, 'Unpublishing…')}>Unpublish</button>
                    <button type="button" className="ghost" onClick={() => void post('/api/addon/draft', { dir: item.dir }, 'Setting to draft…')}>Set to draft</button>
                  </div>
                ) : null}
                {unpublished ? <button type="button" className="ghost" onClick={() => void post('/api/addon/draft', { dir: item.dir }, 'Setting to draft…')}>Set to draft</button> : null}
                {draft ? (
                  <button type="button" className="bin" aria-label={`Delete ${item.addonId}`} onClick={() => setPending({ dir: item.dir, addonId: item.addonId })}>
                    <BinIcon />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {pending ? (
        <div className="shade" onClick={() => setPending(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="dialog" onClick={(event) => event.stopPropagation()}>
            <h3 id="delete-title">
              <span className="warn" aria-hidden="true">!</span>
              Delete this addon?
            </h3>
            <p>This removes the folder for {pending.addonId}. The files are not kept.</p>
            {error ? <p className="error">{error}</p> : null}
            <div className="actions">
              <button type="button" className="ghost" onClick={() => setPending(null)}>Cancel</button>
              <button type="button" className="danger" onClick={() => void post('/api/addon/delete', { dir: pending.dir }, 'Deleting the addon…').then(() => setPending(null))}>Delete</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

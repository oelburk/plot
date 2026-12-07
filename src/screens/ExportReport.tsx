import { useState } from 'react';
import { Modal } from '../components/Modal';
import { saveTextFile } from '../lib/files';
import { pad } from '../lib/format';
import { exportReport } from '../lib/report';
import { currentProject, useStore } from '../store';
import { field, Heading } from './NewProject';

const dateValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function ExportReport() {
  const p = useStore(currentProject);
  const { patch } = useStore.getState();
  const today = new Date();
  const [since, setSince] = useState(() => dateValue(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7)));
  const [includeNotes, setIncludeNotes] = useState(false);
  if (!p) return null;

  const close = () => patch({ overlay: 'none' });
  const save = () => {
    if (!since) return;
    const [y, m, d] = since.split('-').map(Number);
    const html = exportReport(p, useStore.getState().disciplines, { since: new Date(y, m - 1, d), includeNotes });
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
    // ponytail: a rejected save() dialog only reaches the console, like the palette's JSON export
    saveTextFile(`${slug}-report-${dateValue(today)}.html`, html, 'text/html').catch(console.error);
    close();
  };

  return (
    <Modal onClose={close} label="Export report" width={460} top={84}>
      <div className="flex items-start justify-between pl-22 pr-18 pt-20">
        <Heading title="Export report" sub="A single HTML file you can attach or share." />
        <button type="button" title="Close" aria-label="Close" onClick={close} className="size-28 rounded-7 text-17 leading-none text-tertiary hover:bg-white/6 hover:text-fg">
          ×
        </button>
      </div>
      <div className="flex flex-col gap-18 px-22 pb-6 pt-22">
        <label className="flex flex-col gap-7">
          <span className="text-12 text-secondary">Changes since</span>
          <input
            type="date"
            required
            value={since}
            onChange={(e) => setSince(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                save();
              }
            }}
            className={`${field} text-13 [color-scheme:dark]`}
          />
        </label>
        <label className="flex items-center gap-8 text-13 text-secondary">
          <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} />
          Include notes and comments
        </label>
      </div>
      <div className="mt-18 flex items-center justify-end gap-8 border-t border-white/6 py-16 pl-22 pr-18">
        <button type="button" onClick={close} className="rounded-8 px-12 py-7 text-13 text-secondary hover:bg-white/5 hover:text-fg">
          Cancel
        </button>
        <button type="button" onClick={save} aria-disabled={!since} className={`rounded-8 bg-fg px-14 py-8 text-13 font-medium text-app ${since ? 'hover:bg-white' : 'opacity-40'}`}>
          Export
        </button>
      </div>
    </Modal>
  );
}

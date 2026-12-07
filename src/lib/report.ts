import { discColor, discTint, groupByDiscipline, lookup } from './disciplines';
import { pad, plural } from './format';
import { allTasks, stats, width, type Stats } from './progress';
import { CLOSED, DOING, DONE, STATUS_LABELS, type Activity, type Discipline, type Project, type Task } from './types';

const CSS = `
  :root {
    --app: #0e0f12; --card: #131418; --inset: #0b0c0f; --raised: #1a1b20; --line: #22232a;
    --fg: #ececee; --sub: #c4c5cb; --secondary: #a1a2aa; --muted: #7d7e86; --faint: #6f7078; --dim: #45464d;
    --done: oklch(0.8 0.14 150); --doing: oklch(0.82 0.13 80); --todo: #2a2b31; --closed: #5f6068;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--app); color: var(--fg); font: 13px/1.45 ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  .mono { font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
  main { max-width: 880px; margin: 0 auto; padding: 48px 24px 64px; }
  .eyebrow { color: var(--faint); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
  h1 { font-size: 30px; font-weight: 600; letter-spacing: -.02em; margin: 6px 0 4px; }
  .desc { color: var(--secondary); margin: 0; font-size: 14px; }
  .meta { color: var(--muted); font-size: 12px; margin-top: 10px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 22px 24px; margin-top: 22px; }
  .card h2 { font-size: 12px; font-weight: 500; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; margin: 0 0 14px; }

  .head { display: flex; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
  .pct { font-size: 46px; font-weight: 500; letter-spacing: -.03em; line-height: 1; }
  .pct small { font-size: 20px; color: var(--muted); }
  .legend { margin-left: auto; display: flex; gap: 16px; color: var(--secondary); font-size: 12px; }
  .legend b { color: var(--fg); font-weight: 500; margin-left: 4px; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: 0; }
  .bar { display: flex; height: 6px; border-radius: 3px; overflow: hidden; background: var(--todo); }
  .bar span:nth-child(1) { background: var(--done); } .bar span:nth-child(2) { background: var(--doing); }
  .big-bar { height: 8px; margin-top: 18px; }

  .discs { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 18px; margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--line); }
  .disc-top { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .disc-top .p { margin-left: auto; font-weight: 500; }
  .disc-sub { color: var(--faint); font-size: 11.5px; margin-top: 6px; }
  .thin { height: 3px; border-radius: 2px; background: var(--todo); overflow: hidden; }
  .thin span { display: block; height: 100%; }
  .tag { font: 500 10px ui-monospace, monospace; padding: 2px 5px; border-radius: 4px; letter-spacing: .03em; }

  .counts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .count { background: var(--inset); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
  .count b { display: block; font-size: 22px; font-weight: 500; }
  .count span { color: var(--muted); font-size: 12px; }
  .feed { margin: 0; padding: 0; list-style: none; }
  .feed .day { color: var(--faint); font-size: 11px; text-transform: uppercase; letter-spacing: .08em; margin: 14px 0 6px; }
  .feed .day:first-child { margin-top: 0; }
  .feed li.item { display: flex; gap: 10px; padding: 5px 0; color: var(--sub); }
  .feed .t { color: var(--faint); width: 44px; flex: none; }
  .feed q { color: var(--fg); quotes: '"' '"'; }

  .controls { position: sticky; top: 0; z-index: 2; background: var(--app); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 14px 0; margin-top: 18px; }
  .chip { background: transparent; color: var(--secondary); border: 1px solid var(--line); border-radius: 999px; padding: 5px 11px; font: inherit; font-size: 12px; cursor: pointer; }
  .chip[aria-pressed="true"] { background: var(--raised); color: var(--fg); border-color: #33343c; }
  .chip .n { color: var(--faint); margin-left: 4px; font-family: ui-monospace, monospace; font-size: 10.5px; }
  .spacer { flex: 1; }
  .switch { display: flex; align-items: center; gap: 8px; color: var(--secondary); font-size: 12px; cursor: pointer; user-select: none; }
  .switch input { accent-color: oklch(0.78 0.1 250); }
  .link { background: none; border: 0; color: var(--secondary); font: inherit; font-size: 12px; cursor: pointer; padding: 4px 2px; }
  .link:hover { color: var(--fg); }

  .epics { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--card); }
  details.epic + details.epic { border-top: 1px solid var(--line); }
  details.epic > summary { list-style: none; display: grid; grid-template-columns: 14px 26px 1fr 160px 44px; align-items: center; gap: 10px; padding: 14px 20px; cursor: pointer; }
  details.epic > summary::-webkit-details-marker { display: none; }
  details.epic > summary::before { content: '▸'; display: inline-block; color: var(--muted); font-size: 13px; line-height: 1; transition: transform .15s; }
  details.epic[open] > summary::before { transform: rotate(90deg); }
  .idx { color: var(--dim); font-size: 11px; }
  .ename { font-size: 14.5px; font-weight: 500; }
  .ename small { color: var(--faint); font-weight: 400; font-size: 12px; margin-left: 8px; }
  .epct { text-align: right; font-weight: 500; }
  .tasks { margin: 0; padding: 0 20px 14px 70px; list-style: none; }
  .task { display: grid; grid-template-columns: 38px 1fr auto; gap: 10px; align-items: start; padding: 7px 0; border-top: 1px solid #1a1b20; }
  .task .tag { display: inline-block; width: 34px; text-align: center; padding: 2px 0; }
  .task .title { color: var(--sub); }
  .task.s2 .title, .task.s3 .title { color: var(--muted); }
  .task.s3 .title { text-decoration: line-through; }
  .status { font-size: 11.5px; color: var(--secondary); white-space: nowrap; }
  .status i { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 6px; border: 1.5px solid var(--muted); vertical-align: 0; }
  .s1 .status i { border-color: var(--doing); background: color-mix(in oklch, var(--doing) 35%, transparent); }
  .s2 .status i { border-color: var(--done); background: var(--done); }
  .s3 .status i { border-color: var(--closed); background: var(--closed); }
  .changed { display: inline-block; margin-left: 8px; font-size: 11px; color: oklch(0.78 0.1 250); background: oklch(0.78 0.1 250 / 0.12); border-radius: 4px; padding: 1px 6px; }
  .notes { grid-column: 2 / 4; color: var(--muted); font-size: 12px; margin-top: -2px; white-space: pre-wrap; }
  .comment { grid-column: 2 / 4; color: var(--muted); font-size: 12px; border-left: 2px solid var(--line); padding-left: 10px; white-space: pre-wrap; }
  .comment time { color: var(--faint); margin-right: 6px; }
  .empty { color: var(--faint); padding: 24px; text-align: center; }
  .feed-empty { color: var(--faint); margin: 0; }
  [hidden] { display: none !important; }
  footer { color: var(--dim); font-size: 11.5px; text-align: center; margin-top: 36px; }
  @media (max-width: 640px) {
    .counts { grid-template-columns: repeat(2, 1fr); }
    details.epic > summary { grid-template-columns: 14px 1fr 44px; }
    details.epic > summary .idx, details.epic > summary .bar { display: none; }
    .tasks { padding-left: 20px; }
  }
`;

// Shows the controls (hidden in the markup, since they do nothing without script) and filters rows in place.
const SCRIPT = `
const $ = (s, r = document) => [...r.querySelectorAll(s)];
const only = document.getElementById('changed');
const controls = document.getElementById('controls');
let filter = 'all';
function apply() {
  const on = filter !== 'all' || only.checked;
  let any = !on;
  for (const ep of $('details.epic')) {
    let n = 0;
    for (const t of $('.task', ep)) {
      const show = (filter === 'all' || t.dataset.d === filter) && (!only.checked || t.dataset.changed === '1');
      t.hidden = !show;
      n += show;
    }
    ep.hidden = on && !n;
    any ||= n > 0;
  }
  document.getElementById('empty').hidden = any;
}
for (const b of $('[data-filter]'))
  b.addEventListener('click', () => {
    filter = b.dataset.filter;
    for (const x of $('[data-filter]')) x.setAttribute('aria-pressed', x === b);
    apply();
  });
only.addEventListener('change', () => {
  if (only.checked) for (const e of $('details.epic')) e.open = true;
  apply();
});
document.getElementById('expand').onclick = () => $('details.epic').forEach((e) => (e.open = true));
document.getElementById('collapse').onclick = () => $('details.epic').forEach((e) => (e.open = false));
controls.hidden = false;
`;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dm = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const wdm = (d: Date) => `${WEEKDAYS[d.getDay()]} ${dm(d)}`;
const clock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const CHANGE_LABELS = ['Not started', 'Started', 'Done', 'Closed'];

interface Change {
  status?: Activity;
  added?: Activity;
  any: Activity;
}

const bar = (s: Stats, cls = '') => `<div class="bar ${cls}"><span style="width:${width(s.done, s.total)}"></span><span style="width:${width(s.doing, s.total)}"></span></div>`;

export function exportReport(
  project: Project,
  disciplines: Discipline[],
  { since, includeNotes, now = new Date() }: { since: Date; includeNotes: boolean; now?: Date },
): string {
  const tasks = allTasks(project);
  const all = stats(tasks);
  const recent = (project.history ?? []).filter((a) => new Date(a.at) >= since);
  const count = (verb: string, s?: number) => recent.filter((a) => a.verb === verb && (s === undefined || a.s === s)).length;

  // ponytail: history names tasks, not ids, so two tasks with the same title share their changes
  const owners = new Map<string, Task[]>();
  for (const t of tasks) owners.set(t.title, [...(owners.get(t.title) ?? []), t]);
  const changes = new Map<Task, Change>();
  for (const a of [...recent].reverse()) {
    if (/\bthe (epic|project|description)\b/.test(a.verb)) continue;
    let ts = owners.get(a.name) ?? [];
    const renamed = a.verb === 'Renamed' ? /^to "([\s\S]*)"$/.exec(a.to ?? '')?.[1] : undefined;
    if (renamed !== undefined) {
      ts = owners.get(renamed) ?? [];
      owners.set(a.name, [...(owners.get(a.name) ?? []), ...ts]);
    }
    for (const t of ts) {
      const c = changes.get(t) ?? { any: a };
      if (a.verb === 'Marked' && a.s !== undefined) c.status ??= a;
      if (a.verb === 'Added') c.added ??= a;
      changes.set(t, c);
    }
  }

  const tag = (d: Discipline) => `<span class="tag" style="color:${esc(discColor(d.hue))};background:${esc(discTint(d.hue))}">${esc(d.tag)}</span>`;
  const groups = groupByDiscipline(tasks, disciplines);
  const sinceLabel = wdm(since);

  const row = (t: Task) => {
    const c = changes.get(t);
    const badge = c && (c.status ? `${CHANGE_LABELS[c.status.s!]} · ${dm(new Date(c.status.at))}` : c.added ? `Added · ${dm(new Date(c.added.at))}` : `Updated · ${dm(new Date(c.any.at))}`);
    const notes = includeNotes && t.notes.trim() ? `<div class="notes">${esc(t.notes)}</div>` : '';
    const comments = includeNotes ? (t.comments ?? []).map((m) => `<div class="comment"><time datetime="${esc(m.at)}">${dm(new Date(m.at))}</time>${esc(m.text)}</div>`).join('') : '';
    return `<li class="task s${t.s}" data-d="${esc(t.d)}"${c ? ' data-changed="1"' : ''}>${tag(lookup(disciplines, t.d))}<span class="title">${esc(t.title)}${badge ? `<span class="changed">${esc(badge)}</span>` : ''}</span><span class="status"><i></i>${STATUS_LABELS[t.s]}</span>${notes}${comments}</li>`;
  };

  const epics = project.epics
    .map((e, i) => {
      const s = stats(e.tasks);
      return `<details class="epic"><summary><span class="idx mono">${pad(i + 1)}</span><span class="ename">${esc(e.name)}<small>${plural(e.tasks.length, 'task')}</small></span>${bar(s)}<span class="epct">${s.pct}%</span></summary><ul class="tasks">${e.tasks.map(row).join('')}</ul></details>`;
    })
    .join('');

  const days: { label: string; items: Activity[] }[] = [];
  for (const a of [...recent].reverse()) {
    const label = wdm(new Date(a.at));
    if (days.at(-1)?.label === label) days.at(-1)!.items.push(a);
    else days.push({ label, items: [a] });
  }
  const feed = days
    .map(
      (d) =>
        `<li class="day">${d.label}</li>` +
        d.items.map((a) => `<li class="item"><span class="t mono">${clock(new Date(a.at))}</span><span>${[esc(a.verb), a.name && `<q>${esc(a.name)}</q>`, a.to && esc(a.to)].filter(Boolean).join(' ')}</span></li>`).join(''),
    )
    .join('');

  const chip = (key: string, label: string, n: number, color = '') =>
    `<button class="chip" data-filter="${esc(key)}" aria-pressed="${key === 'all'}">${color && `<i class="dot" style="background:${esc(color)};border-radius:50%;width:6px;height:6px"></i>`}${esc(label)}<span class="n">${n}</span></button>`;
  const count4 = [
    ['Done', count('Marked', DONE), 'var(--done)'],
    ['Started', count('Marked', DOING), 'var(--doing)'],
    ['Added', count('Added'), ''],
    ['Closed', count('Marked', CLOSED), 'var(--muted)'],
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(project.name)} · Project report</title>
<style>${CSS}</style>
</head>
<body>
<main>
  <div class="eyebrow">Plot · Project report</div>
  <h1>${esc(project.name)}</h1>
  ${project.desc ? `<p class="desc">${esc(project.desc)}</p>` : ''}
  <div class="meta">Generated ${wdm(now)} ${now.getFullYear()} · Changes since ${sinceLabel} ${since.getFullYear()}</div>

  <section class="card">
    <div class="head">
      <div class="pct">${all.pct}<small>%</small></div>
      <div><div style="font-weight:500">Project complete</div><div style="color:var(--muted);font-size:12px">${all.done} of ${all.total} tasks done · ${plural(project.epics.length, 'epic')}</div></div>
      <div class="legend">
        <span><i class="dot" style="background:var(--done)"></i>Done<b>${all.done}</b></span>
        <span><i class="dot" style="background:var(--doing)"></i>In progress<b>${all.doing}</b></span>
        <span><i class="dot" style="background:var(--todo);border:1px solid var(--dim)"></i>Not started<b>${all.todo}</b></span>
      </div>
    </div>
    ${bar(all, 'big-bar')}
    <div class="discs">${groups
      .map((g) => {
        const s = stats(g.tasks);
        return `<div><div class="disc-top">${tag(g.d)}<span>${esc(g.d.name)}</span><span class="p">${s.pct}%</span></div><div class="thin"><span style="width:${s.pct}%;background:${esc(discColor(g.d.hue))}"></span></div><div class="disc-sub">${s.done} of ${s.total} done</div></div>`;
      })
      .join('')}</div>
  </section>

  <section class="card">
    <h2>Since ${sinceLabel}</h2>
    <div class="counts">${count4.map(([label, n, color]) => `<div class="count"><b${color ? ` style="color:${color}"` : ''}>${n}</b><span>${label}</span></div>`).join('')}</div>
  </section>

  <div class="controls" id="controls" hidden>
    ${chip('all', 'All', tasks.length)}${groups.map((g) => chip(g.d.code, g.d.name, g.tasks.length, discColor(g.d.hue))).join('')}
    <span class="spacer"></span>
    <label class="switch"><input type="checkbox" id="changed" autocomplete="off"> Only changed since ${dm(since)}</label>
    <button class="link" id="expand">Expand all</button>
    <button class="link" id="collapse">Collapse all</button>
  </div>
  <div class="epics">${epics}<div class="empty" id="empty" hidden>No tasks match these filters.</div></div>

  <section class="card">
    <h2>All changes since ${sinceLabel}</h2>
    ${feed ? `<ul class="feed">${feed}</ul>` : '<p class="feed-empty">No changes in this period.</p>'}
  </section>

  <footer>Made with Plot · data as of ${dm(now)} ${now.getFullYear()}, ${clock(now)}</footer>
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

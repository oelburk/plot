import { describe, expect, it } from 'vitest';
import { DEFAULT_DISCIPLINES } from './disciplines';
import { allTasks, stats } from './progress';
import { exportReport } from './report';
import { CLOSED, DOING, DONE, TODO, type Activity, type Project, type Status } from './types';

const since = new Date(2026, 11, 1);
const now = new Date(2026, 11, 7, 13, 40);
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();
let n = 0;
const act = (day: number, verb: string, name: string, extra: Partial<Activity> = {}): Activity => ({ id: `h${n++}`, at: at(day), verb, name, ...extra });
const mark = (day: number, name: string, s: Status) => act(day, 'Marked', name, { s, to: 'as done' });
const task = (title: string, s: Status, d = 'FE') => ({ id: title, title, d, s, notes: '' });

const project = (history: Activity[] = []): Project => ({
  id: 'p',
  name: 'Atlas',
  desc: '',
  epics: [
    { id: 'e1', name: 'Auth', open: false, tasks: [task('Login', DONE), task('Reset', DOING, 'BE'), task('2FA', TODO, 'BE')] },
    { id: 'e2', name: 'Billing', open: false, tasks: [task('Invoices', DONE), task('Legacy', CLOSED, 'UX')] },
  ],
  history,
});
const report = (p: Project, includeNotes = false) => exportReport(p, DEFAULT_DISCIPLINES, { since, includeNotes, now });
const counts = (html: string) => [...html.matchAll(/<div class="count"><b[^>]*>(\d+)<\/b><span>(\w+)<\/span>/g)].map((m) => `${m[2]} ${m[1]}`);

describe('exportReport', () => {
  it('escapes user text', () => {
    const evil = '<script>alert("x")</script>';
    const p = project([act(3, 'Renamed', evil, { to: `to "${evil}"` })]);
    p.name = evil;
    p.desc = evil;
    p.epics[0].name = evil;
    p.epics[0].tasks[0] = { ...task(evil, DONE), notes: evil, comments: [{ id: 'c', text: evil, at: at(3) }] };
    const html = report(p, true);
    expect(html).not.toContain(evil);
    expect(html.match(/<script>/g)).toHaveLength(1);
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  });

  it('escapes discipline codes, tags, names and hues in attributes', () => {
    const evil = '"><img src=x onerror=alert(1)>';
    const p = project();
    p.epics[0].tasks[0].d = evil;
    p.epics[0].tasks[1].d = 'X';
    const disciplines = [{ code: 'X', tag: evil, name: evil, hue: evil as unknown as number }];
    const html = exportReport(p, disciplines, { since, includeNotes: false, now });
    expect(html).not.toContain(evil);
    expect(html).not.toContain('<img');
  });

  it('shows the same percentages as stats()', () => {
    const p = project();
    const html = report(p);
    expect(html).toContain(`<div class="pct">${stats(allTasks(p)).pct}<small>`);
    for (const e of p.epics) expect(html).toContain(`<span class="epct">${stats(e.tasks).pct}%</span>`);
    expect(html).toContain(`<span class="p">${stats(p.epics[0].tasks.filter((t) => t.d === 'BE')).pct}%</span>`);
  });

  it('counts only history since the chosen date', () => {
    const html = report(
      project([
        mark(0, 'Login', DONE),
        act(1, 'Added', 'Reset', { to: 'to Auth' }),
        mark(2, 'Login', DONE),
        mark(3, 'Reset', DOING),
        mark(4, 'Invoices', DONE),
        mark(5, 'Legacy', CLOSED),
        act(6, 'Edited the notes on', 'Login'),
      ]),
    );
    expect(counts(html)).toEqual(['Done 2', 'Started 1', 'Added 1', 'Closed 1']);
    expect(html).toContain('Done · 2 Dec');
    expect(html).toContain('Started · 3 Dec');
    expect(html.match(/data-changed="1"/g)).toHaveLength(4);
  });

  it('follows a renamed task back to its earlier changes', () => {
    const p = project([mark(2, 'Sign in', DONE), act(4, 'Renamed', 'Sign in', { to: 'to "Login"' })]);
    const html = report(p);
    expect(html).toContain('<span class="title">Login<span class="changed">Done · 2 Dec</span>');
  });

  it('leaves out notes and comments unless asked', () => {
    const p = project();
    p.epics[0].tasks[0] = { ...task('Login', DONE), notes: 'secret note', comments: [{ id: 'c', text: 'secret comment', at: at(3) }] };
    expect(report(p)).not.toMatch(/secret/);
    const html = report(p, true);
    expect(html).toContain('secret note');
    expect(html).toContain('secret comment');
  });
});

// Bumps the version, commits, tags and, after confirmation, pushes a release.
// Usage: npm run release [-- patch|minor|major|X.Y.Z] [--dry-run]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const parse = (v) => SEMVER.exec(v)?.slice(1).map(Number);
const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

export function nextVersion(released, bump = 'patch') {
  const current = parse(released);
  if (!current) throw new Error(`invalid released version "${released}"`);
  const [major, minor, patch] = current;
  if (bump === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  if (bump === 'major') return `${major + 1}.0.0`;
  if (!parse(bump)) throw new Error(`expected patch, minor, major or X.Y.Z, got "${bump}"`);
  if (compare(bump, released) <= 0) throw new Error(`${bump} is not greater than the released version ${released}`);
  return bump;
}

// Each pattern captures everything before the version string it replaces.
const VERSION_FIELDS = [
  ['package.json', /("version": ")[^"]+/],
  ['package-lock.json', /("version": ")[^"]+/, /("": \{[^}]*?"version": ")[^"]+/],
  ['src-tauri/tauri.conf.json', /("version": ")[^"]+/],
  ['src-tauri/Cargo.toml', /(\[package\][^[]*?\nversion = ")[^"]+/],
  ['src-tauri/Cargo.lock', /(\[\[package\]\]\nname = "app"\nversion = ")[^"]+/],
];
const OPTIONAL = new Set(['package-lock.json', 'src-tauri/Cargo.lock']);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const fail = (msg) => {
  console.error(`release: ${msg}`);
  process.exit(1);
};

async function main() {
  process.chdir(fileURLToPath(new URL('..', import.meta.url)));
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const rest = args.filter((a) => a !== '--dry-run');
  if (rest.length > 1 || rest[0]?.startsWith('-')) fail('usage: npm run release [-- patch|minor|major|X.Y.Z] [--dry-run]');

  try {
    git('fetch', '--tags', 'origin');
  } catch (e) {
    console.warn(`release: warning: git fetch failed, using local tags and refs\n${e.stderr?.trim() || e.message}`);
  }

  const tags = git('tag', '--list', 'v*').split('\n').map((t) => t.slice(1)).filter((v) => parse(v));
  const released = tags.sort(compare).at(-1);
  const current = released ?? JSON.parse(readFileSync('package.json', 'utf8')).version;
  let next;
  try {
    next = nextVersion(current, rest[0]);
  } catch (e) {
    fail(e.message);
  }
  const tag = `v${next}`;

  const problems = [];
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  if (branch !== 'main') problems.push(`on branch "${branch}", not main`);
  if (git('status', '--porcelain', '--untracked-files=no')) problems.push('working tree has uncommitted changes');
  if (git('rev-list', '--count', 'main..origin/main') !== '0') problems.push('main is behind origin/main, pull first');
  if (git('tag', '--list', tag)) problems.push(`tag ${tag} already exists`);

  const edits = [];
  for (const [file, ...patterns] of VERSION_FIELDS) {
    if (OPTIONAL.has(file) && !existsSync(file)) continue;
    let text = readFileSync(file, 'utf8');
    for (const pattern of patterns) {
      if (!pattern.test(text)) fail(`couldn't find the version in ${file}`);
      text = text.replace(pattern, (_, prefix) => prefix + next);
    }
    edits.push([file, text]);
  }
  const files = edits.map(([file]) => file);

  console.log(`Released: ${released ? `v${released}` : `no tags, package.json is ${current}`}`);
  console.log(`Next:     ${tag}`);
  if (dryRun) {
    for (const p of problems) console.log(`Would stop: ${p}`);
    console.log(`Would update: ${files.join(', ')}`);
    console.log(`Would commit "chore: release ${next}", tag ${tag}, then ask before pushing main and ${tag} to origin.`);
    return;
  }
  if (problems.length) fail(problems.join('; '));

  for (const [file, text] of edits) writeFileSync(file, text);
  git('add', ...files);
  git('commit', '-m', `chore: release ${next}`);
  git('tag', tag);
  console.log(`Committed and tagged ${tag}.`);

  const rl = createInterface({ input: stdin, output: stdout });
  const answer = await rl.question(`Push main and ${tag} to origin? (y/N) `);
  rl.close();
  if (!/^y(es)?$/i.test(answer.trim())) {
    console.log(`Not pushed. Push later with: git push --atomic origin main ${tag}`);
    console.log(`Or undo with: git tag -d ${tag} && git reset --hard HEAD~1`);
    return;
  }
  execFileSync('git', ['push', '--atomic', 'origin', 'main', tag], { stdio: 'inherit' });
  console.log(`Pushed. The Release workflow now builds ${tag}: https://github.com/oelburk/plot/actions`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => fail(e.stderr?.trim() || e.message));

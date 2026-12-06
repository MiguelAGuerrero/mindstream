#!/usr/bin/env node
// Queue helper for the `queue` skill. Run from the repository root.
//
//   node .claude/skills/queue/scripts/queue.cjs list          open items, oldest first, with age
//   node .claude/skills/queue/scripts/queue.cjs remote        item files on origin/* branches that are not here
//   node .claude/skills/queue/scripts/queue.cjs stale <item>  commits since investigated_at touching the item's files
//
// It only reads. Run `git fetch origin` first for `remote` to be current.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const QUEUE = 'docs/queue';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const out = {};
  if (!m) return out;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*?)\s*(#.*)?$/);
    if (!kv) continue;
    let v = kv[2];
    if (v.startsWith('[')) v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    out[kv[1]] = v;
  }
  return out;
}

function openItems() {
  if (!fs.existsSync(QUEUE)) return [];
  return fs.readdirSync(QUEUE)
    .filter((f) => /^\d{8}-.+\.md$/.test(f))
    .map((f) => ({ file: path.join(QUEUE, f), ...frontmatter(fs.readFileSync(path.join(QUEUE, f), 'utf8')) }));
}

function ageDays(captured) {
  const t = Date.parse(captured);
  return Number.isNaN(t) ? '?' : Math.floor((Date.now() - t) / 86400000);
}

function list() {
  const items = openItems().sort((a, b) => String(a.captured).localeCompare(String(b.captured)));
  if (!items.length) return console.log('Queue is empty.');
  const today = new Date().toISOString().slice(0, 10);
  for (const it of items) {
    const age = ageDays(it.captured);
    const flags = [];
    if (typeof age === 'number' && age > 30) flags.push('OLD');
    if (it.status === 'deferred' && it.until && it.until <= today) flags.push('DEFER-DUE');
    console.log([it.status || '?', it.kind || '?', it.size || '-', `${age}d`, path.basename(it.file, '.md'), it.title || '', flags.join(' ')].join('\t'));
  }
}

function remote() {
  const here = new Set();
  for (const dir of [QUEUE, path.join(QUEUE, 'closed')]) {
    if (fs.existsSync(dir)) fs.readdirSync(dir).forEach((f) => here.add(f));
  }
  const branches = git('for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin')
    .split('\n').filter((b) => b && b !== 'origin/HEAD' && b !== 'origin');
  const found = new Map();
  for (const b of branches) {
    let files;
    try { files = git('ls-tree', '-r', '--name-only', b, '--', QUEUE).split('\n'); } catch { continue; }
    for (const f of files) {
      const name = path.basename(f);
      if (!/^\d{8}-.+\.md$/.test(name) || here.has(name)) continue;
      if (!found.has(f)) found.set(f, []);
      found.get(f).push(b);
    }
  }
  if (!found.size) return console.log('No items on other branches that are not here.');
  for (const [f, bs] of found) console.log(`${f}\t${bs.join(' ')}`);
}

function stale(item) {
  if (!item) { console.error('usage: stale <item file or id>'); process.exit(2); }
  const file = fs.existsSync(item) ? item : path.join(QUEUE, item.endsWith('.md') ? item : `${item}.md`);
  const fm = frontmatter(fs.readFileSync(file, 'utf8'));
  if (!fm.investigated_at) return console.log('Not investigated yet (no investigated_at).');
  const files = Array.isArray(fm.files) ? fm.files : [];
  if (!files.length) return console.log(`No files listed; cannot check. investigated_at=${fm.investigated_at}`);
  const log = git('log', '--oneline', `${fm.investigated_at}..HEAD`, '--', ...files);
  console.log(log ? `CHANGED since ${fm.investigated_at}; re-read before trusting findings:\n${log}` : `Current: no commits touch ${files.join(', ')} since ${fm.investigated_at}.`);
}

const [cmd, arg] = process.argv.slice(2);
const commands = { list, remote, stale };
if (!cmd) list();
else if (commands[cmd]) commands[cmd](arg);
else { console.error(`unknown command: ${cmd}`); process.exit(2); }

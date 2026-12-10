#!/usr/bin/env node
// agent-brief-mcp: an MCP server (stdio, no dependencies) that lets an AI coding
// agent write and check a six-line project brief before it starts work.
// By the Ninja Builder Team, https://ninjabuilder.app (MIT).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';

const VERSION = '0.1.0';
const PARTS = [
  ['for', 'For', 'who will use it, in one sentence'],
  ['job', 'Job', 'the one thing version one must do end to end'],
  ['done', 'Done when', 'two to five checks a person can do themselves'],
  ['out', 'Out of scope', 'what to leave for later'],
  ['stack', 'Stack', 'limits on the tech'],
  ['report', 'Report', 'how the agent should say what changed'],
];

export function parseBrief(text) {
  const found = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = line.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').replace(/\*\*/g, '').match(/^([A-Za-z ]+?)\s*:\s*(.*)$/);
    if (!m) continue;
    const label = m[1].trim().toLowerCase();
    const part = PARTS.find(([, l]) => l.toLowerCase() === label);
    if (part) found[part[0]] = m[2].trim();
  }
  return found;
}

export function checkBrief(text) {
  const f = parseBrief(text);
  const problems = [];
  for (const [key, label, hint] of PARTS) {
    const v = f[key];
    if (!v) { problems.push(`Missing "${label}:" (${hint})`); continue; }
    if (v.length < 4) problems.push(`"${label}" is too short to act on`);
  }
  if (f.done) {
    const n = f.done.split(/;|,| and /).filter(s => s.trim()).length;
    if (n < 2) problems.push('"Done when" should list at least two checks (separate them with ";")');
    if (n > 5) problems.push('"Done when" has more than five checks: version one is too big');
  }
  if (f.job && /\b(and also|as well as|plus)\b/i.test(f.job)) problems.push('"Job" names more than one thing: pick one');
  return problems;
}

export function renderBrief(b) {
  const list = v => Array.isArray(v) ? v.join('; ') : (v || '');
  return ['# Brief', '',
    `- **For**: ${b.for || ''}`, `- **Job**: ${b.job || ''}`, `- **Done when**: ${list(b.done)}`,
    `- **Out of scope**: ${list(b.out_of_scope)}`, `- **Stack**: ${b.stack || ''}`, `- **Report**: ${b.report || ''}`, ''].join('\n');
}

const TOOLS = [
  { name: 'check_brief', description: 'Check a six-line project brief (For, Job, Done when, Out of scope, Stack, Report) before starting a coding task. Pass the brief text, or a project folder that has BRIEF.md or AGENT-BRIEF.md. Returns the problems to fix, or "ready".',
    inputSchema: { type: 'object', properties: { text: { type: 'string', description: 'Brief text' }, folder: { type: 'string', description: 'Project folder to read BRIEF.md / AGENT-BRIEF.md from' } } } },
  { name: 'write_brief', description: 'Write a six-line brief to BRIEF.md in a project folder so every new agent chat starts from the same page. Checks it first and refuses to write an incomplete brief.',
    inputSchema: { type: 'object', required: ['folder', 'for', 'job', 'done', 'out_of_scope', 'stack', 'report'], properties: {
      folder: { type: 'string' }, for: { type: 'string' }, job: { type: 'string' },
      done: { type: 'array', items: { type: 'string' } }, out_of_scope: { type: 'array', items: { type: 'string' } },
      stack: { type: 'string' }, report: { type: 'string' } } } },
  { name: 'brief_template', description: 'Return an empty six-line brief template with a one-line hint per part.', inputSchema: { type: 'object', properties: {} } },
];

function readBriefFrom(folder) {
  for (const n of ['BRIEF.md', 'AGENT-BRIEF.md']) { const p = join(resolve(folder), n); if (existsSync(p)) return readFileSync(p, 'utf8'); }
  throw new Error(`No BRIEF.md or AGENT-BRIEF.md in ${folder}`);
}

function callTool(name, a = {}) {
  if (name === 'brief_template') return PARTS.map(([, l, h]) => `- **${l}**: <${h}>`).join('\n');
  if (name === 'check_brief') {
    const text = a.text ?? (a.folder ? readBriefFrom(a.folder) : null);
    if (text == null) throw new Error('Pass "text" or "folder"');
    const p = checkBrief(text);
    return p.length ? 'Fix before starting:\n- ' + p.join('\n- ') : 'ready';
  }
  if (name === 'write_brief') {
    const md = renderBrief(a); const p = checkBrief(md);
    if (p.length) return 'Not written. Fix first:\n- ' + p.join('\n- ');
    const out = join(resolve(a.folder), 'BRIEF.md'); writeFileSync(out, md); return `Wrote ${out}`;
  }
  throw new Error(`Unknown tool ${name}`);
}

function handle(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') return { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'agent-brief', version: VERSION } };
  if (method === 'tools/list') return { tools: TOOLS };
  if (method === 'tools/call') {
    try { return { content: [{ type: 'text', text: callTool(params.name, params.arguments) }] }; }
    catch (e) { return { content: [{ type: 'text', text: String(e.message) }], isError: true }; }
  }
  if (method === 'ping') return {};
  if (id !== undefined) throw Object.assign(new Error('Method not found'), { code: -32601 });
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('agent-brief-mcp')) {
  const rl = createInterface({ input: process.stdin });
  rl.on('line', line => {
    if (!line.trim()) return;
    let msg; try { msg = JSON.parse(line); } catch { return; }
    if (msg.id === undefined) return; // notification
    try { const result = handle(msg); process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }) + '\n'); }
    catch (e) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: e.code || -32603, message: e.message } }) + '\n'); }
  });
}

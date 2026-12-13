// Time and token use of a Claude Code session, read from its local transcript (.jsonl).
// Usage: node scripts/measure-session.js <transcript.jsonl> [from-ISO] [to-ISO]
// Prints one line per user message: wall minutes until the next one, AI working minutes (until the last answer
// before the next user message), model calls, output tokens, new input tokens, cache-read tokens; then totals.
// The transcript stays on the local machine; it is not part of the repo.
const fs = require('fs');
const [file, from, to] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/measure-session.js <transcript.jsonl> [from-ISO] [to-ISO]'); process.exit(1); }
const T = s => new Date(s).getTime(), lo = from ? T(from) : 0, hi = to ? T(to) : Infinity;
const calls = new Map(), users = [];
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim()) continue; let o; try { o = JSON.parse(line); } catch { continue; }
  if (o.type === 'user') { const c = o.message && o.message.content;
    const isTool = Array.isArray(c) && c.some(x => x.type === 'tool_result');
    const text = typeof c === 'string' ? c : Array.isArray(c) ? ((c.find(x => x.type === 'text') || {}).text) : null;
    if (text && !isTool && !/^<(system|command|local)/.test(text)) users.push({ ts: o.timestamp, text: text.replace(/\s+/g, ' ').slice(0, 50) }); }
  if (o.type === 'assistant' && o.message && o.message.usage) { const u = o.message.usage;   // last record per message id wins
    calls.set(o.message.id, { ts: o.timestamp, out: u.output_tokens || 0, inp: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0), cr: u.cache_read_input_tokens || 0 }); }
}
const A = [...calls.values()], U = users.filter(u => T(u.ts) >= lo && T(u.ts) < hi);
const tot = { wall: 0, ai: 0, n: 0, out: 0, inp: 0, cr: 0 };
U.forEach((u, i) => { const s = T(u.ts), e = i + 1 < U.length ? T(U[i + 1].ts) : Math.min(hi, Date.now());
  const L = A.filter(x => T(x.ts) >= s && T(x.ts) < e), ai = L.length ? Math.max(...L.map(x => T(x.ts))) - s : 0;
  const r = { wall: e - s, ai, n: L.length, out: L.reduce((a, x) => a + x.out, 0), inp: L.reduce((a, x) => a + x.inp, 0), cr: L.reduce((a, x) => a + x.cr, 0) };
  Object.keys(tot).forEach(k => tot[k] += r[k]);
  console.log([u.ts.slice(0, 16), (r.wall / 6e4).toFixed(1), (r.ai / 6e4).toFixed(1), r.n, r.out, r.inp, r.cr, u.text].join('\t')); });
console.log(['TOTAL', (tot.wall / 6e4).toFixed(1), (tot.ai / 6e4).toFixed(1), tot.n, tot.out, tot.inp, tot.cr].join('\t'));

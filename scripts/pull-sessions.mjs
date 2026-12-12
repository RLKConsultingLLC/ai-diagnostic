// Read-only pull of recent diagnostic sessions for drop-off analysis.
import { readFileSync } from 'node:fs';
import { Redis } from '@upstash/redis';

// --- load creds from scratch env file (never printed) ---
const env = {};
for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
  const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (m) { let v = m[2].replace(/^"(.*)"$/, '$1'); if (v.endsWith('\\n')) v = v.slice(0, -2); env[m[1]] = v; }
}
const redis = new Redis({ url: env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL, token: env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN });

const INDEX = 'diag:sessions:index';
const nowMs = Date.now();

const et = (iso) => iso ? new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
const mins = (a, b) => (a && b) ? Math.round((new Date(b) - new Date(a)) / 60000) : null;

const total = await redis.zcount(INDEX, 0, nowMs + 86400000);
const ids = await redis.zrange(INDEX, nowMs + 86400000, 0, { byScore: true, rev: true, offset: 0, count: 40 });

console.log(`TOTAL SESSIONS EVER: ${total}`);
console.log(`Showing newest ${ids.length}\n`);

const rows = [];
for (const id of ids) {
  const raw = await redis.get(`diag:session:${id}`);
  if (!raw) continue;
  const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const p = s.companyProfile || {};
  rows.push({
    id: id.slice(0, 8),
    created: et(s.createdAt),
    stopped: et(s.lastUpdatedAt),
    durMin: mins(s.createdAt, s.lastUpdatedAt),
    status: s.status,
    answered: (s.responses?.length ?? 0) + '/61',
    qIdx: s.currentQuestionIndex,
    company: p.companyName || '—',
    industry: p.industryDisplayLabel || p.industry || '—',
    rev: p.revenue ? '$' + (p.revenue / 1e6).toFixed(0) + 'M' : '—',
    emp: p.employeeCount ?? '—',
    exec: [p.executiveName, p.executiveEmail].filter(Boolean).join(' / ') || '—',
    _createdMs: new Date(s.createdAt).getTime(),
    _full: s,
  });
}

console.table(rows.map(({ _full, _createdMs, ...r }) => r));

// Yesterday (ET) window, incomplete only
const dayStart = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
dayStart.setHours(0, 0, 0, 0);
const yStart = dayStart.getTime() - 86400000;
const yEnd = dayStart.getTime();
const incompleteStatuses = new Set(['intake', 'in_progress']);
const targets = rows.filter(r => r._createdMs >= yStart && r._createdMs < yEnd && incompleteStatuses.has(r.status));

console.log(`\n=== YESTERDAY (ET) INCOMPLETE: ${targets.length} ===`);
for (const t of targets) {
  const s = t._full;
  console.log('\n--- session ' + s.id + ' ---');
  console.log(JSON.stringify({
    createdAt: s.createdAt, lastUpdatedAt: s.lastUpdatedAt, status: s.status,
    currentQuestionIndex: s.currentQuestionIndex, responseCount: s.responses?.length,
    companyProfile: s.companyProfile,
    responses: (s.responses || []).map(r => ({ q: r.questionId, dim: r.dimension, v: r.value ?? r.answer ?? r.score, at: r.answeredAt })),
  }, null, 2));
}

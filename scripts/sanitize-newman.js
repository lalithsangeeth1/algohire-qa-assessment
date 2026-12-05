const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const rawPath = path.join(root, 'evidence', 'api', 'newman-results.raw.json');
const outputPath = path.join(root, 'evidence', 'api', 'newman-results.json');
const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

const secretKey = /authorization|cookie|set-cookie|token|password/i;
function headers(list = []) {
  return list.map(h => ({ key: h.key, value: secretKey.test(h.key) ? '[REDACTED]' : h.value }));
}
function bodyText(stream) {
  if (!stream) return '';
  const text = Buffer.from(stream.data || stream).toString('utf8');
  return text.replace(/("token"\s*:\s*")[^"]+("?)/gi, '$1[REDACTED]$2')
    .replace(/("password"\s*:\s*")[^"]+("?)/gi, '$1[REDACTED]$2')
    .slice(0, 12000);
}

const executions = raw.run.executions.map(e => ({
  name: e.item.name,
  request: {
    method: e.request.method,
    url: e.request.url?.toString ? e.request.url.toString() : e.request.url,
    headers: headers(e.request.header),
    body: bodyText(e.request.body?.raw)
  },
  response: {
    code: e.response?.code,
    status: e.response?.status,
    responseTimeMs: e.response?.responseTime,
    headers: headers(e.response?.header),
    body: bodyText(e.response?.stream)
  },
  assertions: (e.assertions || []).map(a => ({ name: a.assertion, passed: !a.error, error: a.error?.message || null }))
}));

const out = {
  generatedAt: new Date().toISOString(),
  collection: raw.collection?.name,
  summary: {
    iterations: raw.run.stats.iterations,
    requests: raw.run.stats.requests,
    tests: raw.run.stats.tests,
    assertions: raw.run.stats.assertions,
    failures: raw.run.failures.map(f => ({ source: f.source?.name, test: f.error?.test, message: f.error?.message }))
  },
  executions
};
fs.writeFileSync(outputPath, JSON.stringify(out, null, 2));
fs.unlinkSync(rawPath);
console.log(JSON.stringify({ outputPath, requestCount: executions.length, failureCount: out.summary.failures.length, rawDeleted: true }, null, 2));

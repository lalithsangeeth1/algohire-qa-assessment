const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');

const root = path.resolve(__dirname, '..');
const seed = fs.readFileSync(path.join(root, 'sql', 'schema-and-seed.sql'), 'utf8');
const queryText = fs.readFileSync(path.join(root, 'sql', 'queries.sql'), 'utf8');
const evidenceDir = path.join(root, 'evidence', 'sql');

function parseQueries(text) {
  const marker = /^-- ((?:Q|A)\d+)\. (.+)$/gm;
  const found = [...text.matchAll(marker)];
  return found.map((match, index) => ({
    id: match[1],
    title: match[2],
    sql: text.slice(match.index + match[0].length, found[index + 1]?.index ?? text.length).trim(),
  }));
}

function markdownTable(rows) {
  if (!rows.length) return '_No rows._';
  const columns = Object.keys(rows[0]);
  const clean = value => String(value ?? 'NULL').replaceAll('|', '\\|').replaceAll('\n', ' ');
  return [
    `| ${columns.join(' | ')} |`,
    `| ${columns.map(() => '---').join(' | ')} |`,
    ...rows.map(row => `| ${columns.map(column => clean(row[column])).join(' | ')} |`),
  ].join('\n');
}

function normalizeValue(value) {
  if (value instanceof Date) return value.toISOString().replace('.000Z', 'Z');
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeValue(item)]));
  }
  return value;
}

(async () => {
  const db = new PGlite();
  await db.exec(seed);
  const engine = await db.query('SELECT version() AS version');
  const results = [];

  for (const query of parseQueries(queryText)) {
    const result = await db.query(query.sql);
    results.push({ ...query, rowCount: result.rows.length, rows: normalizeValue(result.rows) });
  }

  fs.mkdirSync(evidenceDir, { recursive: true });
  const payload = {
    executedAt: new Date().toISOString(),
    fixedAssessmentClock: '2026-03-01 00:00:00',
    engine: engine.rows[0].version,
    sourceFiles: ['sql/schema-and-seed.sql', 'sql/queries.sql'],
    results,
  };
  fs.writeFileSync(path.join(evidenceDir, 'results.json'), `${JSON.stringify(payload, null, 2)}\n`);

  const markdown = [
    '# SQL execution evidence',
    '',
    `- Engine: ${payload.engine}`,
    `- Executed: ${payload.executedAt}`,
    `- Fixed assessment clock: ${payload.fixedAssessmentClock}`,
    '- Dataset: exact schema and seed from the assessment PDF',
    '',
    ...results.flatMap(result => [
      `## ${result.id}: ${result.title}`,
      '',
      `Rows: ${result.rowCount}`,
      '',
      markdownTable(result.rows),
      '',
    ]),
  ].join('\n');
  fs.writeFileSync(path.join(evidenceDir, 'results.md'), markdown);
  console.log(`Executed ${results.length} queries; wrote evidence/sql/results.json and results.md`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

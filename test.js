// Offline tests: node test.js  (mocks the Gemini call)
const assert = require('assert');
const handler = require('./api/analyze');
const { normalize, parseModelJson } = handler._test;

assert.deepStrictEqual(parseModelJson('```json\n{"a":1}\n```'), { a: 1 });
assert.deepStrictEqual(parseModelJson('Here you go: {"a":2} thanks'), { a: 2 });
const n = normalize({ breakdown: { skills: 150, experience: 50, education: -5, keywords: '60' }, tips: [{ priority: 'low', tip: 'b' }, { priority: 'bogus', tip: 'a' }, { priority: 'high', tip: 'c' }] });
assert.strictEqual(n.score, Math.round(100 * 0.4 + 50 * 0.3 + 60 * 0.2 + 0));
assert.deepStrictEqual(n.tips.map((t) => t.tip), ['c', 'a', 'b']);

(async () => {
  process.env.GEMINI_API_KEY = 'x';
  global.fetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
    breakdown: { skills: 70, experience: 60, education: 90, keywords: 55 }, summary: 'ok', matched_keywords: ['React'], missing_keywords: ['TypeScript'],
    strengths: ['s'], gaps: ['g'], tips: [{ priority: 'high', tip: 'Add TypeScript' }], rewrites: [{ original: 'a', improved: 'b' }] }) }] } }] }) });
  const mk = () => { const r = { code: 0, status(c) { r.code = c; return r; }, json(o) { r.body = o; return r; } }; return r; };
  const long = 'x'.repeat(100);
  let res = mk(); await handler({ method: 'POST', headers: {}, body: { resume: long, jobDescription: long } }, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.score, 66); assert.strictEqual(res.body.label, 'Good match');
  res = mk(); await handler({ method: 'POST', headers: {}, body: { resume: 'short', jobDescription: long } }, res);
  assert.strictEqual(res.code, 400);
  res = mk(); await handler({ method: 'GET', headers: {} }, res); assert.strictEqual(res.code, 405);
  console.log('All tests passed');
})();

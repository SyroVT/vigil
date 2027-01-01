const t = require('node:test'), a = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), A = require('../lib/antigravity');
const note = (home, product, port, pid = process.pid, key = 'k-' + port) => { const d = path.join(home, product, 'daemon'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `hub_${port}.json`), JSON.stringify({ pid, httpPort: port, httpsPort: 0, lsVersion: '2.38.0', csrfToken: key })); };
const temp = c => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vigil-ag-')); c.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const server = async (c, answers) => { const s = http.createServer((q, r) => { q.resume(); const m = q.url.split('/').pop(), ok = q.headers['x-codeium-csrf-token'] === 'k-' + s.address().port && m in answers; s.asked.push(m); r.statusCode = ok ? 200 : 401; r.end(JSON.stringify(ok ? answers[m] : {})); }); s.asked = []; await new Promise(k => s.listen(0, '127.0.0.1', k)); c.after(() => s.close()); return s; };
const chat = (summary, status, ago) => ({ summary, status: 'CASCADE_RUN_STATUS_' + status, lastModifiedTime: new Date(Date.now() - ago).toISOString(), workspaces: [{ workspaceFolderAbsoluteUri: 'file:///c%3A/code/My%20shop' }] });
const quota = { response: { groups: [{ displayName: 'Gemini Models', buckets: [{ bucketId: 'gemini-weekly', window: 'weekly', remaining: { remainingFraction: .8 } }, { bucketId: 'gemini-5h', window: '5h', resetTime: '2027-01-01T00:00:00Z' }, { bucketId: 'x' }] }] } };
t('finds running servers and skips crashed, damaged and backed up notes', c => {
  const h = temp(c); note(h, 'antigravity', 5001); note(h, 'antigravity-ide', 5002); note(h, 'antigravity', 5003, 999); note(h, 'antigravity-backup', 5004); note(h, 'other', 5005); note(h, 'antigravity', 5006, process.pid, 'bad\r\nkey'); fs.writeFileSync(path.join(h, 'antigravity', 'daemon', 'hub_1.json'), '{');
  a.deepEqual(A.find(h, p => p !== 999).map(x => [x.product, x.http]), [['Antigravity', 5001], ['Antigravity IDE', 5002]]); a.deepEqual(A.find(path.join(h, 'nothing')), []);
});
t('one server that leaves its note in both folders is counted once', c => { const h = temp(c); note(h, 'antigravity-ide', 5001); note(h, 'antigravity', 5001); a.deepEqual(A.find(h, () => true).map(x => x.product), ['Antigravity']); });
t('limits: a missing number with a reset time is used up, and with neither is left out', () => a.deepEqual(A.limits(quota).map(l => [l.group, l.name, l.left]), [['Gemini Models', 'Week', .8], ['Gemini Models', '5 hours', 0]]));
t('odd answers never throw', () => { for (const x of [null, {}, { response: null }, { groups: 'x' }, { trajectorySummaries: null }]) { a.deepEqual(A.limits(x), []); a.deepEqual(A.chats(x), []); a.equal(A.person(x).email, ''); } });
t('a stuck agent is not counted as working', () => { const l = A.chats({ trajectorySummaries: { a: chat('Old', 'RUNNING', 36e5), b: chat('New', 'RUNNING', 1000), c: chat('Done', 'IDLE', 10) } }); a.deepEqual(l.map(x => [x.title, x.running]), [['New', true], ['Done', false], ['Old', false]]); a.equal(l[0].folder, 'My shop'); });
t('two accounts stay apart, one account in two windows is joined, and stopping is noticed', async c => {
  const h = temp(c), who = e => ({ userStatus: { email: e, userTier: { name: 'Pro' } } });
  const w = await server(c, { GetUserStatus: who('work@example.com'), RetrieveUserQuotaSummary: quota, GetAllCascadeTrajectories: { trajectorySummaries: { a: chat('Fix checkout', 'RUNNING', 1000) } } });
  const answers = { GetUserStatus: who('me@example.com'), GetAllCascadeTrajectories: { trajectorySummaries: { b: chat('Side thing', 'IDLE', 1000) } } }, p = await server(c, answers);
  note(h, 'antigravity', w.address().port); note(h, 'antigravity-ide', p.address().port);
  const g = new A.Antigravity({ home: h, alive: () => true }), stopped = []; let v; g.on('state', x => { v = x; }); g.on('stopped', x => stopped.push(x.title)); g.on_ = true;
  await g.look(); a.equal(v.state, 'on'); a.deepEqual(v.accounts.map(x => [x.email, x.running, x.limits.length]), [['work@example.com', 1, 2], ['me@example.com', 0, 0]]); a.ok(!JSON.stringify(v).includes('k-' + w.address().port), 'the key never reaches the screens');
  answers.GetUserStatus = who('Work@example.com'); answers.GetAllCascadeTrajectories.trajectorySummaries.a = chat('Fix checkout', 'IDLE', 0); w.close(); w.closeAllConnections(); fs.rmSync(path.join(h, 'antigravity'), { recursive: true });
  await g.look(); a.deepEqual(stopped, ['Fix checkout']);
  fs.rmSync(path.join(h, 'antigravity-ide'), { recursive: true }); await g.look(); a.equal(v.state, 'closed'); a.equal(v.accounts.length, 1);
  a.equal(A.join([{ product: 'Antigravity', email: 'A@x.y', limits: [], chats: [] }, { product: 'Antigravity IDE', email: 'a@x.y', limits: [], chats: [] }]).length, 1);
});
t('a refused key is reported, not hidden', async c => { const h = temp(c), s = await server(c, {}); note(h, 'antigravity', s.address().port); const g = new A.Antigravity({ home: h, alive: () => true }); let v; g.on('state', x => { v = x; }); g.on_ = true; await g.look(); a.equal(v.state, 'error'); a.match(v.note, /401/); });
t('signed out says so, and a plan without limits is told apart from a failed answer', async c => {
  const h = temp(c), answers = { GetUserStatus: { userStatus: { cascadeModelConfigData: { errorMessage: 'error getting token source: You are not logged into Antigravity.' } } } }, s = await server(c, answers); note(h, 'antigravity', s.address().port);
  const g = new A.Antigravity({ home: h, alive: () => true }); let v; g.on('state', x => { v = x; }); g.on_ = true;
  await g.look(); a.equal(v.state, 'out'); a.deepEqual(v.accounts, []); a.ok(!s.asked.includes('RetrieveUserQuotaSummary'));
  answers.GetUserStatus = { userStatus: { email: 'work@example.com', userTier: { name: 'Team plan' } } }; answers.GetAllCascadeTrajectories = {};
  await g.look(); a.equal(v.state, 'on'); a.equal(v.accounts[0].none, false);
  answers.RetrieveUserQuotaSummary = { response: {} }; g.quota.clear(); await g.look(); a.equal(v.accounts[0].none, true); a.deepEqual(v.accounts[0].chats, []);
});

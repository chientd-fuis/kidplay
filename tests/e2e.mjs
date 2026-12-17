// KidPlay end-to-end test: families signing in with Google (a fake Google runs inside this
// script), child accounts with default games by age, adding older games, every game template
// played to the reward screen, family data kept apart, PIN locking, limits, offline play, screens.
//
// 1. Start a test server on a fresh demo database, pointed at the fake Google:
//      NEXT_PUBLIC_E2E=1 npm run build
//      rm -f .data/e2e.json
//      DEMO_DB_FILE=.data/e2e.json APP_URL=http://localhost:3100 GOOGLE_CLIENT_ID=test-client GOOGLE_CLIENT_SECRET=test-secret \
//      GOOGLE_AUTH_URL=http://localhost:3200/auth GOOGLE_TOKEN_URL=http://localhost:3200/token \
//      GOOGLE_JWKS_URL=http://localhost:3200/jwks GOOGLE_ISSUER=https://fake-google.test npm start -- -p 3100
// 2. Run:  node tests/e2e.mjs http://localhost:3100
//    Uses your installed Google Chrome; set CHROME_PATH to use another Chromium.
// Screenshots go to tests/screens/.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
import http from 'http';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';

const BASE = process.argv[2] || 'http://localhost:3100';
const OUT = new URL('./screens/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const PW = 'matkhau-test-1';
const results = [];
const errors = [];
const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond, extra }); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(name, false, String(e.message).split('\n')[0]); } };

// ---------------------------------------------------------------- fake Google (OpenID Connect)
const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
let nextUser = null;
const codes = new Map();
const fake = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost:3200');
  if (u.pathname === '/auth') {
    const code = Math.random().toString(36).slice(2);
    codes.set(code, { user: nextUser, nonce: u.searchParams.get('nonce'), aud: u.searchParams.get('client_id') });
    const back = new URL(u.searchParams.get('redirect_uri'));
    back.searchParams.set('code', code); back.searchParams.set('state', u.searchParams.get('state'));
    res.writeHead(302, { location: back.toString() }); return res.end();
  }
  if (u.pathname === '/token') {
    let b = ''; for await (const c of req) b += c;
    const c = codes.get(new URLSearchParams(b).get('code'));
    if (!c) { res.writeHead(400); return res.end(); }
    const idt = await new SignJWT({ email: c.user.email, email_verified: true, name: c.user.name, nonce: c.nonce })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer('https://fake-google.test').setAudience(c.aud).setSubject(c.user.sub)
      .setIssuedAt().setExpirationTime('5m').sign(privateKey);
    res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ id_token: idt }));
  }
  if (u.pathname === '/jwks') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ keys: [jwk] })); }
  res.writeHead(404); res.end();
});
await new Promise((r) => fake.listen(3200, r));

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
// Two families, each with its own device (separate cookies).
const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
const ctxB = await browser.newContext({ viewport: { width: 1180, height: 820 } });
const watch = (pg) => { pg.on('pageerror', (e) => errors.push(e.message)); pg.on('dialog', (d) => d.accept()); };
const api = (pg, path, method = 'GET', body) => pg.evaluate(async ([p, m, b]) => {
  const r = await fetch(p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
}, [path, method, body]);
async function googleSignIn(pg, user) {
  nextUser = user;
  await pg.goto(BASE + '/parent/login');
  await pg.getByRole('link', { name: 'Đăng nhập bằng Google' }).click();
  await pg.waitForURL(BASE + '/parent');
}

// ---------------------------------------------------------------- owner account (password)
const ownerCtx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
const owner = await ownerCtx.newPage(); watch(owner);
await step('owner: password login, forced change', async () => {
  await owner.goto(BASE + '/parent');
  await owner.waitForURL('**/parent/login');
  await owner.locator('summary').click().catch(() => {});
  await owner.fill('#u', 'bame'); await owner.fill('#p', 'sai'); await owner.click('form button.abtn.primary');
  await owner.waitForSelector('p.err');
  ok('owner: wrong password refused', true);
  await owner.fill('#p', 'kidplay123'); await owner.click('form button.abtn.primary');
  await owner.waitForURL('**/parent/password');
  ok('owner: API locked until password changed', (await api(owner, '/api/admin/games')).status === 403);
  await owner.fill('#o', 'kidplay123'); await owner.fill('#n1', PW); await owner.fill('#n2', PW);
  await owner.click('form button.abtn.primary');
  await owner.waitForURL(BASE + '/parent');
  const r = await api(owner, '/api/admin/games/b-count-fruit', 'PUT', { title: { vi: 'Đếm trái cây', en: 'Count the fruit' }, template: 'count', config: { items: ['fruits/apple'], min: 1, max: 5, rounds: 5, options: 3 }, thumb: 'fruits/apple', kind: 'game', subject: 'math', defaultAges: [3, 4] });
  ok('owner: can edit a built-in game', r.status === 200);
});

// ---------------------------------------------------------------- family A
const parent = await ctx.newPage(); watch(parent);
const MOM = { sub: 'g-mom-1', email: 'me.cua.na@gmail.com', name: 'Mẹ của Na' };
let na, bin;
await step('family A: Google sign-in, create children with default games', async () => {
  await parent.goto(BASE + '/');
  ok('new device shows the welcome screen', await parent.getByText('Chào mừng đến KidPlay!').isVisible());
  await googleSignIn(parent, MOM);
  ok('Google sign-in opens the family area', await parent.getByText('Chưa có tài khoản bé nào').isVisible());
  await parent.screenshot({ path: OUT + 'parent-empty.png' });
  ok('built-in games cannot be edited by a family', (await api(parent, '/api/admin/games/b-count-fruit', 'PUT', { title: { vi: 'x' }, template: 'count', config: {} })).status === 403);
  // create Na (5 years) through the form
  await parent.getByRole('link', { name: 'Thêm bé đầu tiên' }).click();
  await parent.fill('#cn', 'Na');
  ok('login name suggested from the name', (await parent.inputValue('#cu')) === 'na');
  await parent.getByRole('radio', { name: '5 tuổi' }).click();
  await parent.getByRole('radio', { name: 'fox' }).click();
  await parent.fill('#cp', '1234');
  await parent.screenshot({ path: OUT + 'parent-add-child.png', fullPage: true });
  await parent.getByRole('button', { name: 'Tạo tài khoản bé' }).click();
  await parent.waitForURL(/\/parent\/children\/[^/]+\?created=1/);
  na = parent.url().split('/children/')[1].split('?')[0];
  const kids = (await api(parent, '/api/admin/children')).json.children;
  const k = kids.find((x) => x.id === na);
  ok('new child gets the games for age 5', k.gameIds.includes('b-pattern-color') && k.lessonIds.includes('b-l-sequence') && !k.gameIds.includes('b-times-table'), `${k.gameIds.length} games, ${k.lessonIds.length} lessons`);
  const dup = await api(parent, '/api/admin/children', 'POST', { name: 'Na 2', username: 'na', age: 4, avatar: 'animals/cat', pin: '1111' });
  ok('login name must be unique in the family', dup.status === 400 && dup.json.error === 'username-taken');
  const b = await api(parent, '/api/admin/children', 'POST', { name: 'Bin', username: 'bin', age: 8, avatar: 'heroes/bolt', pin: '4321' });
  bin = b.json.id;
  ok('second child (8 years) created', b.status === 200);
  // add an older-age game to Na from her page
  await parent.goto(BASE + '/parent/children/' + na);
  await parent.getByRole('button', { name: '8 tuổi', exact: true }).first().click();
  const row = parent.locator('div.row', { hasText: 'Bảng cửu chương' }).last();
  await row.getByRole('button', { name: 'Thêm' }).click();
  await parent.waitForTimeout(600);
  await parent.screenshot({ path: OUT + 'parent-child-page.png', fullPage: true });
  const k2 = (await api(parent, '/api/admin/children')).json.children.find((x) => x.id === na);
  ok('parent adds an older-age game (times tables) to a 5-year-old', k2.gameIds.includes('b-times-table'));
  for (const id of [na, bin]) await api(parent, `/api/admin/children/${id}`, 'PUT', { from: '00:00', to: '23:59' });
  const bad = await api(parent, `/api/admin/children/${na}`, 'PUT', { from: '20:00', to: '08:00' });
  ok('play hours must run forwards', bad.status === 400);
});

// One test game per template, given to Na.
const TEST_GAMES = [  ['count', { items: ['fruits/apple'], min: 2, max: 6, rounds: 3, options: 3 }],
  ['math', { mode: 'equation', range: 20, ops: ['+', '-'], carry: false, rounds: 3 }],
  ['math', { mode: 'missing', range: 20, ops: ['+', '-'], rounds: 3, icons: ['objects/milk'] }],
  ['math', { mode: 'compare', range: 10, rounds: 3, icons: ['fruits/pear'] }],
  ['math', { mode: 'sequence', range: 20, rounds: 3 }],
  ['math', { mode: 'bond', range: 10, rounds: 3 }],
  ['math', { mode: 'picture', range: 10, ops: ['+'], rounds: 3, icons: ['fruits/lemon'] }],
  ['math', { mode: 'symbol', range: 20, ops: ['+', '-'], rounds: 3, icons: ['fruits/apple', 'fruits/grape', 'fruits/durian'] }],
  ['math', { mode: 'equation', range: 100, ops: ['×', '÷'], rounds: 3, tables: [2, 3] }],
  ['memory', { pairs: 3, pool: ['animals/cat', 'animals/dog', 'animals/pig'] }],
  ['pattern', { rounds: 3, kinds: ['AB', 'ABC'], pool: 'colors' }],
  ['pattern', { rounds: 3, kinds: ['AAB'], pool: ['fruits/apple', 'fruits/pear', 'fruits/grape'] }],
  ['choose', { auto: 'letter', letters: 'AĂÂ', rounds: 3, options: 3 }],
  ['choose', { auto: 'number', max: 9, rounds: 3, options: 3 }],
  ['choose', { rounds: [{ prompt: { vi: 'Đâu là con mèo?', en: 'Cat?' }, options: [{ char: 'animals/cat', correct: true }, { char: 'animals/dog' }] }] }],
  ['trace', { chars: ['O', 'L'], rounds: 2 }],
  ['draw', { mode: 'dots', shapes: ['star', 'house'] }],
  ['draw', { mode: 'free' }],
];
const created = [];
await step('family A: create one game per template for Na', async () => {
  for (const [i, [template, config]] of TEST_GAMES.entries()) {
    const r = await api(parent, '/api/admin/games', 'POST', { title: { vi: `TEST ${i} ${template} ${config.mode || config.auto || ''}`.trim(), en: `TEST ${i}` }, template, config, thumb: 'animals/cat', kind: 'game', subject: 'logic', childIds: [na] });
    if (r.status !== 200) throw new Error(`create ${template}: ${r.status}`);
    created.push({ id: r.json.id, template, config, title: `TEST ${i}` });
  }
  ok('created ' + created.length + ' test games', created.length === TEST_GAMES.length);
});

// ---------------------------------------------------------------- child: pick picture, PIN
const kid = await ctx.newPage(); watch(kid);
await step('kid: start screen shows the family\'s children; PIN locks after 3 wrong codes', async () => {
  await kid.goto(BASE + '/');
  await kid.waitForSelector('.kidcard');
  ok('start screen shows Na and Bin', (await kid.locator('.kidcard .nm').allInnerTexts()).join(',') === 'Na,Bin');
  await kid.screenshot({ path: OUT + 'kid-pick.png' });
  await kid.locator('.kidcard', { hasText: 'Bin' }).click();
  await kid.waitForURL('**/kid/' + bin);
  const type = async (code) => { for (const d of code) await kid.getByRole('button', { name: d, exact: true }).click(); await kid.waitForTimeout(500); };
  await type('0000'); await type('1111');
  ok('wrong PIN shows message', /Chưa đúng/.test(await kid.locator('[role=status]').innerText()));
  await type('2222');
  ok('third wrong PIN locks', /Hỏi bố mẹ/.test(await kid.locator('[role=status]').innerText()));
  const r = await api(kid, `/api/kids/${bin}/unlock`, 'POST', { pin: '4321' });
  ok('server refuses even the right PIN while locked', r.status === 401 && r.json?.error === 'locked');
  await kid.goto(BASE + '/');
  await kid.locator('.kidcard', { hasText: 'Na' }).click();
  await kid.waitForURL('**/kid/' + na);
  for (const d of '1234') await kid.getByRole('button', { name: d, exact: true }).click();
  await kid.waitForSelector('.tile', { timeout: 20000 });
  ok('Na enters with her PIN', true);
  ok('Na sees the older game her parent added', await kid.locator('.tile', { hasText: 'Bảng cửu chương' }).isVisible());
});

// ---------------------------------------------------------------- child: every template
async function solve(pg, g) {
  const host = pg.locator('.kid-page');
  for (let guard = 0; guard < 60; guard++) {
    if (await pg.getByText(/Giỏi quá!|Cố gắng lắm!|Great job!|Good try!/).first().isVisible().catch(() => false)) return true;
    if (g.template === 'memory') {
      const cards = await pg.locator('button[data-c]').evaluateAll((els) => els.map((e, i) => ({ i, c: e.getAttribute('data-c') })));
      const seen = new Set();
      for (const a of cards) {
        if (seen.has(a.c)) continue; seen.add(a.c);
        const pair = cards.filter((x) => x.c === a.c);
        await pg.locator('button[data-c]').nth(pair[0].i).click(); await pg.locator('button[data-c]').nth(pair[1].i).click();
        await pg.waitForTimeout(700);
      }
      await pg.waitForTimeout(1500); continue;
    }
    if (g.template === 'trace') {
      const cv = pg.locator('canvas');
      await pg.waitForTimeout(500);
      const pts = await cv.evaluate((c) => {
        const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data, s = c.clientWidth / w, out = [];
        for (let y = 0; y < h; y += 6) { let run = null; for (let X = 0; X < w; X++) { const k = (y * w + X) * 4; const fill = d[k] === 243 && d[k + 1] === 244 && d[k + 2] === 246; if (fill && run === null) run = X; if ((!fill || X === w - 1) && run !== null) { out.push([run * s, y * s, X * s]); run = null; } } }
        return out;
      });
      const box = await cv.boundingBox();
      for (const [x0, y, x1] of pts) { await pg.mouse.move(box.x + x0 + 2, box.y + y); await pg.mouse.down(); await pg.mouse.move(box.x + x1 - 2, box.y + y, { steps: 3 }); await pg.mouse.up(); }
      await pg.getByRole('button', { name: 'Xong' }).click();
      await pg.waitForTimeout(1500); continue;
    }
    if (g.template === 'draw') {
      if (g.config.mode === 'dots') {
        await pg.waitForSelector('canvas[data-dots]');
        const dots = JSON.parse(await pg.locator('canvas').getAttribute('data-dots'));
        const box = await pg.locator('canvas').boundingBox();
        for (const [x, y] of dots) { await pg.mouse.click(box.x + x, box.y + y); await pg.waitForTimeout(80); }
        await pg.waitForTimeout(1600); continue;
      }
      const box = await pg.locator('canvas').boundingBox();
      await pg.mouse.move(box.x + 50, box.y + 50); await pg.mouse.down(); await pg.mouse.move(box.x + 200, box.y + 160, { steps: 8 }); await pg.mouse.up();
      await pg.getByRole('button', { name: 'Lưu tranh' }).click(); await pg.waitForTimeout(600);
      await pg.getByRole('button', { name: 'Xong' }).click(); await pg.waitForTimeout(800); continue;
    }
    const right = host.locator('[data-ok="true"]');
    if (await right.count()) { await right.first().click(); await pg.waitForTimeout(1250); } else await pg.waitForTimeout(300);
  }
  return false;
}

await step('kid: play every template to the reward screen', async () => {
  await kid.waitForSelector('.tile', { timeout: 20000 });
  await kid.screenshot({ path: OUT + 'kid-home-1180.png' });
  for (const g of created) {
    await kid.locator('.tile', { hasText: g.title + ' ' }).first().click();
    await kid.waitForTimeout(700);
    if (g === created[0]) await kid.screenshot({ path: OUT + 'kid-game-count.png' });
    const done = await solve(kid, g);
    ok(`game ${g.title}: ${g.template} ${g.config.mode || g.config.auto || (Array.isArray(g.config.rounds) ? 'custom' : '')} reaches reward`, done);
    if (done && g.template === 'trace') ok('trace: tracing the letter earns stars', await kid.locator('svg path[fill="#FACC15"]').count() >= 3);
    if (!done) await kid.screenshot({ path: OUT + `stuck-${g.title.replace(/\s/g, '-')}.png` });
    await kid.getByRole('button', { name: 'Về nhà' }).click().catch(() => kid.getByRole('button', { name: 'Thoát' }).click());
    await kid.waitForSelector('.tile');
  }
  const st = await api(parent, '/api/admin/stats');
  const s6 = st.json.perChild.find((a) => a.childId === na);
  ok('results reach the parent stats', s6.plays >= created.length - 1, `${s6.plays} plays, ${s6.stars} stars`);
  ok('saved drawing reaches the parent gallery', st.json.artworks.length >= 1);
});

// ---------------------------------------------------------------- lessons, learn-first, offline, limit
let mi;
async function enter(pg, name, pin) {
  await pg.goto(BASE + '/');
  await pg.locator('.kidcard', { hasText: name }).click();
  await pg.waitForURL('**/kid/**');
  if (await pg.getByRole('button', { name: '1', exact: true }).isVisible().catch(() => false)) for (const d of pin) await pg.getByRole('button', { name: d, exact: true }).click();
  await pg.waitForSelector('.tile, h1', { timeout: 20000 });
  await pg.waitForTimeout(1500);
}
await step('kid: lesson from the learning map, learn-first rule', async () => {
  mi = (await api(parent, '/api/admin/children', 'POST', { name: 'Mi', username: 'mi', age: 4, avatar: 'animals/bunny', pin: '2468' })).json.id;
  await api(parent, `/api/admin/children/${mi}`, 'PUT', { learnFirst: true, from: '00:00', to: '23:59' });
  await enter(kid, 'Mi', '2468');
  ok('learn-first locks the Play area', await kid.locator('.lockover').isVisible());
  await kid.getByRole('button', { name: 'Học bài tiếp' }).click();
  const done = await solve(kid, { template: 'choose', config: {} });
  ok('first lesson reaches reward', done);
  await kid.getByRole('button', { name: 'Về nhà' }).click();
  await kid.waitForSelector('.tile');
  ok('Play opens after today\'s lesson', !(await kid.locator('.lockover').isVisible()));
  await kid.getByRole('button', { name: 'Bản đồ học tập' }).click();
  await kid.waitForTimeout(500);
  await kid.screenshot({ path: OUT + 'kid-map.png' });
  ok('map shows the finished lesson', await kid.locator('button[aria-label="Số 1 đến 5"]').evaluate((b) => getComputedStyle(b).backgroundColor === 'rgb(21, 128, 61)'));
});

await step('kid: games keep working offline after loading', async () => {
  await enter(kid, 'Na', '1234');
  await ctx.setOffline(true);
  try {
    await kid.locator('.tile', { hasText: created[1].title + ' ' }).first().click();
    const done = await solve(kid, created[1]);
    ok('offline: a game plays to the reward screen', done);
    await kid.getByRole('button', { name: 'Về nhà' }).click();
  } finally { await ctx.setOffline(false); }
});

await step('kid: daily limit ends play', async () => {
  await api(parent, `/api/admin/children/${mi}`, 'PUT', { dailyLimitMinutes: 5 });
  await enter(kid, 'Mi', '2468');
  await api(kid, '/api/kid/session', 'POST', { items: [{ kind: 'time', seconds: 300 }] });
  await kid.reload();
  await kid.waitForTimeout(3500);
  ok('time is up after 5 minutes', await kid.getByText('Hết giờ chơi hôm nay rồi').isVisible());
});

// ---------------------------------------------------------------- family B cannot see family A
await step('family B: separate family, no access to family A', async () => {
  const pb = await ctxB.newPage(); watch(pb);
  await googleSignIn(pb, { sub: 'g-dad-2', email: 'bo.cua.tom@gmail.com', name: 'Bố của Tom' });
  ok('family B starts with no children', (await api(pb, '/api/admin/children')).json.children.length === 0);
  ok('family B cannot change family A\'s child', (await api(pb, `/api/admin/children/${na}`, 'PUT', { name: 'X' })).status === 404);
  ok('family B cannot delete family A\'s child', (await api(pb, `/api/admin/children/${na}`, 'DELETE')).status === 404);
  ok('family B cannot edit family A\'s game', (await api(pb, `/api/admin/games/${created[0].id}`, 'PUT', { title: { vi: 'X' }, template: 'count', config: {} })).status === 404);
  ok('family B does not see family A\'s games', !(await api(pb, '/api/admin/games')).json.games.some((g) => g.id === created[0].id));
  ok('family B cannot unlock family A\'s child from its device', (await api(pb, `/api/kids/${na}/unlock`, 'POST', { pin: '1234' })).status === 404);
  ok('family B cannot read family A\'s child bundle', (await api(pb, `/api/kids/${na}/bundle`)).status === 401);
  const st = (await api(pb, '/api/admin/stats')).json;
  ok('family B stats are empty', st.recent.length === 0 && st.artworks.length === 0);
  const tom = await api(pb, '/api/admin/children', 'POST', { name: 'Tom', username: 'na', age: 7, avatar: 'animals/lion', pin: '1357' });
  ok('the same login name can be used in another family', tom.status === 200);
  const g = await api(pb, '/api/admin/games', 'POST', { title: { vi: 'Game của Tom' }, template: 'count', config: { items: ['fruits/apple'] }, thumb: 'fruits/apple', childIds: [tom.json.id, na] });
  const naAfter = (await api(parent, '/api/admin/children')).json.children.find((x) => x.id === na);
  ok('family B cannot give its games to family A\'s child', g.status === 200 && !naAfter.gameIds.includes(g.json.id));
  await pb.goto(BASE + '/');
  ok('family B\'s device shows only Tom', (await pb.locator('.kidcard .nm').allInnerTexts()).join(',') === 'Tom');
  // signing in again with the same Google account returns to the same family
  await api(pb, '/api/admin/logout', 'POST');
  await googleSignIn(pb, { sub: 'g-dad-2', email: 'bo.cua.tom@gmail.com', name: 'Bố của Tom' });
  ok('same Google account opens the same family', (await api(pb, '/api/admin/children')).json.children.length === 1);
  await pb.close();
});

// ---------------------------------------------------------------- screen sizes
const SIZES = [['ipad-11', 1194, 834], ['ipad-mini', 1133, 744], ['ipad-10', 1080, 810], ['iphone-landscape', 844, 390], ['iphone-se-landscape', 667, 375], ['iphone-portrait', 390, 844]];
await step('layout: no sideways overflow on iPad and phone sizes', async () => {
  await api(parent, `/api/admin/children/${mi}`, 'PUT', { dailyLimitMinutes: 60 });
  for (const [name, w, h] of SIZES) {
    const p = await ctx.newPage(); watch(p);
    await p.setViewportSize({ width: w, height: h });
    for (const [path, label] of [['/', 'pick'], ['/kid/' + mi, 'home']]) {
      await p.goto(BASE + path);
      await p.waitForTimeout(path === '/' ? 800 : 3500);
      await p.screenshot({ path: OUT + `${label}-${name}.png` });
      const over = await p.evaluate(() => [...document.querySelectorAll('.kid-page *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 2 || r.bottom > innerHeight + 2) && getComputedStyle(e).position !== 'absolute' && !e.closest('.tiles, [style*="overflow"]'); }).length);
      if (name !== 'iphone-portrait') ok(`layout ${label} ${name}: nothing outside the screen`, over === 0, over + ' elements outside');
      else ok(`layout ${name}: asks to rotate`, await p.locator('.rotate').isVisible());
    }
    if (name === 'iphone-landscape') {
      await p.locator('.tile').first().click(); await p.waitForTimeout(800);
      await p.screenshot({ path: OUT + `game-${name}.png` });
    }
    await p.close();
  }
});

ok('no JavaScript errors on any page', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
fake.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);

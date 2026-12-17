// Business logic shared by API routes and server pages.
// Every family (parent account) only ever sees its own children, games, results and drawings.
import 'server-only';
import bcrypt from 'bcryptjs';
import { col, Doc } from './db';
import { today, nowHHMM } from './util';
import { AGES } from './seed';
import { BYPASS_LOGIN } from './auth';

export const TEMPLATES = ['count', 'math', 'memory', 'pattern', 'trace', 'draw', 'choose', 'viet', 'shadow', 'riddle', 'jigsaw', 'shapes', 'road'] as const;
const PIN_MAX_FAILS = 3, PIN_LOCK_MS = 60_000;
const ADMIN_MAX_FAILS = 5, ADMIN_LOCK_MS = 5 * 60_000;
const DUMMY_HASH = bcrypt.hashSync('not-a-password', 10); // equal timing for unknown usernames
export const DEFAULT_LIMIT: Record<number, number> = { 3: 20, 4: 20, 5: 30, 6: 45, 7: 45, 8: 45, 9: 45, 10: 45 };
const CHAR_RE = /^[a-z]+\/[a-z0-9-]+$/;
const USER_RE = /^[a-z0-9._-]{2,24}$/;

// ---------------------------------------------------------------- parents
export async function passwordLogin(username: string, password: string) {
  const parents = await col('parents');
  const a = await parents.findOne({ username: String(username || '').trim().toLowerCase() });
  if (!a || !a.passwordHash) { await bcrypt.compare('x', DUMMY_HASH); return { ok: false, error: 'wrong' }; }
  if (a.lockedUntil > Date.now()) return { ok: false, error: 'locked', waitMs: a.lockedUntil - Date.now() };
  if (await bcrypt.compare(String(password || ''), a.passwordHash)) {
    await parents.updateOne({ _id: a._id }, { $set: { failed: 0, lockedUntil: 0, lastLoginAt: Date.now() } });
    return { ok: true, id: a._id!, mustChange: !!a.mustChangePassword };
  }
  const failed = (a.failed || 0) + 1, lock = failed >= ADMIN_MAX_FAILS;
  await parents.updateOne({ _id: a._id }, { $set: { failed: lock ? 0 : failed, lockedUntil: lock ? Date.now() + ADMIN_LOCK_MS : 0 } });
  return { ok: false, error: lock ? 'locked' : 'wrong', waitMs: lock ? ADMIN_LOCK_MS : 0 };
}

// Google sign-in: the same Google account always opens the same family.
export async function googleLogin(u: { sub: string; email: string; name: string; picture: string | null }) {
  const parents = await col('parents');
  let p = await parents.findOne({ googleSub: u.sub }) || await parents.findOne({ email: u.email });
  if (!p) {
    try {
      p = await parents.insertOne({ role: 'parent', googleSub: u.sub, email: u.email, name: u.name, picture: u.picture, username: null, passwordHash: null, createdAt: Date.now(), lastLoginAt: Date.now() });
    } catch { p = await parents.findOne({ email: u.email }); } // two first logins at once
  } else {
    await parents.updateOne({ _id: p._id }, { $set: { googleSub: u.sub, name: u.name, picture: u.picture, lastLoginAt: Date.now() } });
  }
  return p!._id!;
}

export async function changePassword(id: string, oldPw: string, newPw: string) {
  if (typeof newPw !== 'string' || newPw.length < 8) return { ok: false, error: 'short' };
  const parents = await col('parents');
  const a = await parents.findOne({ _id: id });
  if (!a?.passwordHash) return { ok: false, error: 'google' };
  if (!(await bcrypt.compare(String(oldPw || ''), a.passwordHash))) return { ok: false, error: 'wrong' };
  if (await bcrypt.compare(newPw, a.passwordHash)) return { ok: false, error: 'same' };
  await parents.updateOne({ _id: id }, { $set: { passwordHash: await bcrypt.hash(newPw, 10), mustChangePassword: false } });
  return { ok: true };
}

export async function parentInfo(id: string) {
  const a = await (await col('parents')).findOne({ _id: id });
  return a ? { id: a._id!, name: a.name || a.username, email: a.email || null, username: a.username || null, role: a.role, picture: a.picture || null, hasPassword: !!a.passwordHash, mustChange: !!a.mustChangePassword } : null;
}

// ---------------------------------------------------------------- games visible to a family
// Built-in games are shared by everyone; games a parent makes belong to that family only.
async function visibleGames(parentId: string) {
  const games = await col('games');
  const [builtIn, own] = await Promise.all([games.find({ builtIn: true }, { sort: { order: 1 } }), games.find({ parentId }, { sort: { createdAt: 1 } })]);
  return [...builtIn, ...own];
}
const canUseGame = (g: Doc | undefined, parentId: string) => !!g && (g.builtIn || g.parentId === parentId);

export async function defaultsForAge(age: number) {
  const games = await (await col('games')).find({ builtIn: true }, { sort: { order: 1 } });
  const fits = games.filter((g) => !g.hidden && (g.defaultAges || []).includes(age));
  return { gameIds: fits.filter((g) => g.kind === 'game').map((g) => g._id!), lessonIds: fits.filter((g) => g.kind === 'lesson').map((g) => g._id!) };
}

// ---------------------------------------------------------------- children (parent side)
const publicChild = (c: Doc) => ({ id: c._id!, name: c.name, avatar: c.avatar, age: c.age, enabled: !!c.enabled, hasPin: !!c.pinHash });

export async function listChildren(parentId: string): Promise<any[]> {
  const kids = await (await col('children')).find({ parentId }, { sort: { createdAt: 1 } });
  const sessions = await (await col('sessions')).find({ parentId, day: today() });
  return kids.map(({ pinHash, ...c }) => {
    const s = sessions.filter((x) => x.childId === c._id);
    return { ...c, id: c._id, hasPin: !!pinHash, todayMinutes: Math.floor(s.reduce((n, x) => n + (x.seconds || 0), 0) / 60), todayStars: s.reduce((n, x) => n + (x.stars || 0), 0) };
  });
}

export async function getChild(parentId: string, childId: string): Promise<any> {
  const c = await (await col('children')).findOne({ _id: childId, parentId });
  if (!c) return null;
  const { pinHash, ...rest } = c;
  return { ...rest, id: c._id, hasPin: !!pinHash };
}

function checkChildFields(p: Record<string, any>, partial: boolean) {
  const set: Doc = {};
  if ('name' in p || !partial) { const n = String(p.name || '').trim().slice(0, 30); if (!n) return { error: 'name' }; set.name = n; }
  if ('username' in p || !partial) { const u = String(p.username || '').trim().toLowerCase(); if (!USER_RE.test(u)) return { error: 'username' }; set.username = u; }
  if ('age' in p || !partial) { const a = Number(p.age); if (!AGES.includes(a)) return { error: 'age' }; set.age = a; }
  if ('avatar' in p || !partial) { if (!CHAR_RE.test(p.avatar || '')) return { error: 'avatar' }; set.avatar = p.avatar; }
  if ('enabled' in p) set.enabled = !!p.enabled;
  if ('learnFirst' in p) set.learnFirst = !!p.learnFirst;
  if ('dailyLimitMinutes' in p) set.dailyLimitMinutes = Math.max(5, Math.min(240, Math.round(Number(p.dailyLimitMinutes) || 30)));
  if ('from' in p) { if (!/^\d{2}:\d{2}$/.test(p.from)) return { error: 'hours' }; set.from = p.from; }
  if ('to' in p) { if (!/^\d{2}:\d{2}$/.test(p.to)) return { error: 'hours' }; set.to = p.to; }
  if ('lang' in p) { if (!['vi', 'en'].includes(p.lang)) return { error: 'lang' }; set.lang = p.lang; }
  return { set };
}

export async function createChild(parentId: string, p: Record<string, any>) {
  const r = checkChildFields(p, false);
  if ('error' in r) return { ok: false, error: r.error };
  if (!/^\d{4}$/.test(String(p.pin || ''))) return { ok: false, error: 'pin' };
  const children = await col('children');
  if (await children.findOne({ parentId, username: r.set.username })) return { ok: false, error: 'username-taken' };
  if ((await children.countDocuments({ parentId })) >= 12) return { ok: false, error: 'too-many' };
  const defaults = await defaultsForAge(r.set.age);
  const doc = await children.insertOne({
    parentId, ...r.set, enabled: true, pinHash: await bcrypt.hash(String(p.pin), 10), pinFails: 0, pinLockedUntil: 0,
    dailyLimitMinutes: DEFAULT_LIMIT[r.set.age], learnFirst: false, from: '06:00', to: '21:00', lang: 'vi',
    ...defaults, createdAt: Date.now(), updatedAt: Date.now(),
  });
  return { ok: true, id: doc._id };
}

export async function updateChild(parentId: string, childId: string, p: Record<string, any>) {
  const children = await col('children');
  const cur = await children.findOne({ _id: childId, parentId });
  if (!cur) return { ok: false, error: 'missing' };
  const r = checkChildFields(p, true);
  if ('error' in r) return { ok: false, error: r.error };
  const set: Doc = { ...r.set, updatedAt: Date.now() };
  if (set.username && set.username !== cur.username && await children.findOne({ parentId, username: set.username })) return { ok: false, error: 'username-taken' };
  if ((set.from || cur.from) >= (set.to || cur.to)) return { ok: false, error: 'hours' };
  if ('pin' in p) {
    if (!/^\d{4}$/.test(String(p.pin))) return { ok: false, error: 'pin' };
    set.pinHash = await bcrypt.hash(String(p.pin), 10); set.pinFails = 0; set.pinLockedUntil = 0;
  }
  if (p.resetGames) Object.assign(set, await defaultsForAge(set.age || cur.age));
  const visible = Object.fromEntries((await visibleGames(parentId)).map((g) => [g._id, g]));
  for (const k of ['gameIds', 'lessonIds']) {
    if (k in p) {
      if (!Array.isArray(p[k])) return { ok: false, error: k };
      set[k] = [...new Set(p[k].map(String))].filter((id) => canUseGame(visible[id as string], parentId));
    }
  }
  await children.updateOne({ _id: childId, parentId }, { $set: set });
  return { ok: true };
}

export async function deleteChild(parentId: string, childId: string) {
  const n = await (await col('children')).deleteOne({ _id: childId, parentId });
  if (!n) return { ok: false };
  for (const c of ['sessions', 'progress', 'artworks'] as const) await (await col(c)).deleteMany({ childId, parentId });
  return { ok: true };
}

// ---------------------------------------------------------------- children (device side)
export async function familyChildren(parentId: string) {
  const kids = await (await col('children')).find({ parentId }, { sort: { createdAt: 1 } });
  return kids.map(publicChild);
}

export async function childForDevice(parentId: string, childId: string) {
  const c = await (await col('children')).findOne({ _id: childId, parentId });
  return c ? publicChild(c) : null;
}

export async function unlockChild(parentId: string, childId: string, pin: string) {
  const children = await col('children');
  const c = await children.findOne({ _id: childId, parentId });
  if (!c || !c.enabled) return { ok: false, error: 'closed' };
  if (c.pinLockedUntil > Date.now()) return { ok: false, error: 'locked', waitMs: c.pinLockedUntil - Date.now() };
  if (BYPASS_LOGIN || !c.pinHash || await bcrypt.compare(String(pin || ''), c.pinHash)) {
    await children.updateOne({ _id: childId }, { $set: { pinFails: 0, pinLockedUntil: 0 } });
    return { ok: true };
  }
  const fails = (c.pinFails || 0) + 1, lock = fails >= PIN_MAX_FAILS;
  await children.updateOne({ _id: childId }, { $set: { pinFails: lock ? 0 : fails, pinLockedUntil: lock ? Date.now() + PIN_LOCK_MS : 0 } });
  return { ok: false, error: lock ? 'locked' : 'wrong', waitMs: lock ? PIN_LOCK_MS : 0, left: PIN_MAX_FAILS - fails };
}

const publicGame = (g: Doc) => ({ id: g._id, title: g.title, template: g.template, config: g.config, thumb: g.thumb, kind: g.kind, subject: g.subject, unit: g.unit, parentMade: !g.builtIn, updatedAt: g.updatedAt });

// Everything one child needs, sent once after the PIN.
export async function bundle(parentId: string, childId: string) {
  const c = await (await col('children')).findOne({ _id: childId, parentId });
  if (!c || !c.enabled) return null;
  const ids = [...(c.gameIds || []), ...(c.lessonIds || [])];
  const docs = (await (await col('games')).find({ _id: { $in: ids } })).filter((g) => canUseGame(g, parentId) && !g.hidden);
  const byId = Object.fromEntries(docs.map((d) => [d._id, d]));
  const pick = (list: string[]) => (list || []).map((id) => byId[id]).filter(Boolean).map(publicGame);
  const progress = await (await col('progress')).find({ childId });
  const sessionsToday = await (await col('sessions')).find({ childId, day: today() });
  return {
    child: { id: c._id, name: c.name, age: c.age, avatar: c.avatar },
    settings: { dailyLimitMinutes: c.dailyLimitMinutes, learnFirst: !!c.learnFirst, from: c.from, to: c.to, lang: c.lang || 'vi' },
    now: nowHHMM(),
    usedSeconds: sessionsToday.reduce((n, x) => n + (x.seconds || 0), 0),
    starsToday: sessionsToday.reduce((n, x) => n + (x.stars || 0), 0),
    lessonsDoneToday: new Set(sessionsToday.filter((s) => s.kind === 'lesson' && s.stars > 0).map((s) => s.gameId)).size,
    // lessons in course order (built-ins by catalog order, the parent's own after), so new lessons slot in place
    games: pick(c.gameIds), lessons: pick([...(c.lessonIds || [])].sort((a, b) => (byId[a]?.builtIn ? byId[a].order : 1e6) - (byId[b]?.builtIn ? byId[b].order : 1e6))),
    progress: Object.fromEntries(progress.map((p) => [p.lessonId, { stars: p.bestStars, done: !!p.done, level: p.level || 1 }])),
  };
}

// A game level is passed with 2 stars or more; the next one then opens (one level at a time).
export const PASS_STARS = 2, MAX_LEVEL = 50;

export async function recordSession(kid: { childId: string; parentId: string }, s: { gameId?: string; kind?: string; seconds?: number; stars?: number; correct?: number; total?: number; level?: number }) {
  const seconds = Math.max(0, Math.min(3600, Math.round(Number(s.seconds) || 0)));
  const stars = Math.max(0, Math.min(3, Math.round(Number(s.stars) || 0)));
  const kind = s.kind === 'lesson' ? 'lesson' : s.kind === 'time' ? 'time' : 'game';
  const gameId = typeof s.gameId === 'string' ? s.gameId.slice(0, 80) : null;
  await (await col('sessions')).insertOne({ ...kid, gameId, kind, seconds, stars, correct: Number(s.correct) || 0, total: Number(s.total) || 0, day: today(), at: Date.now() });
  if (kind === 'lesson' && gameId && stars > 0) {
    const pr = await col('progress');
    const id = `${kid.childId}:${gameId}`;
    const cur = await pr.findOne({ _id: id });
    await pr.updateOne({ _id: id }, { $set: { ...kid, lessonId: gameId, bestStars: Math.max(stars, cur?.bestStars || 0), done: true, at: Date.now() } }, { upsert: true });
  }
  const level = Math.round(Number(s.level) || 0);
  if (kind === 'game' && gameId && level >= 1 && stars >= PASS_STARS) {
    const pr = await col('progress');
    const id = `${kid.childId}:${gameId}`;
    const cur = await pr.findOne({ _id: id });
    const reached = cur?.level || 1;
    if (level <= reached) { // only the level that is open counts, so levels cannot be skipped
      const next = Math.min(MAX_LEVEL, Math.max(reached, level + 1));
      await pr.updateOne({ _id: id }, { $set: { ...kid, lessonId: gameId, level: next, bestStars: Math.max(stars, cur?.bestStars || 0), done: false, at: Date.now() } }, { upsert: true });
    }
  }
}

export async function saveArtwork(kid: { childId: string; parentId: string }, dataUrl: string) {
  if (!/^data:image\/(png|jpeg);base64,/.test(dataUrl) || dataUrl.length > 600_000) return false;
  if ((await (await col('artworks')).countDocuments({ childId: kid.childId })) >= 200) return false;
  await (await col('artworks')).insertOne({ ...kid, dataUrl, at: Date.now() });
  return true;
}

// ---------------------------------------------------------------- games (parent side)
export async function listGames(parentId: string): Promise<any[]> {
  const games = await visibleGames(parentId);
  const kids = await (await col('children')).find({ parentId }, { sort: { createdAt: 1 } });
  return games.map((g) => ({
    ...g, id: g._id,
    childIds: kids.filter((c) => (c.gameIds || []).includes(g._id) || (c.lessonIds || []).includes(g._id)).map((c) => c._id),
  }));
}

export async function getGameFor(parentId: string, id: string) {
  const g = await (await col('games')).findOne({ _id: id });
  return canUseGame(g || undefined, parentId) ? g : null;
}

function cleanGame(p: Record<string, any>) {
  const title = { vi: String(p.title?.vi || '').trim().slice(0, 80), en: String(p.title?.en || p.title?.vi || '').trim().slice(0, 80) };
  if (!title.vi) return { error: 'title' };
  if (!TEMPLATES.includes(p.template)) return { error: 'template' };
  if (!p.config || typeof p.config !== 'object' || JSON.stringify(p.config).length > 50_000) return { error: 'config' };
  return {
    doc: {
      title, template: p.template, config: p.config,
      thumb: CHAR_RE.test(p.thumb || '') ? p.thumb : 'animals/cat',
      kind: p.kind === 'lesson' ? 'lesson' : 'game',
      subject: ['math', 'reading', 'writing', 'drawing', 'logic', 'riddle', 'life'].includes(p.subject) ? p.subject : 'logic',
      unit: p.unit?.vi ? { vi: String(p.unit.vi).slice(0, 60), en: String(p.unit.en || p.unit.vi).slice(0, 60) } : null,
      defaultAges: Array.isArray(p.defaultAges) ? p.defaultAges.map(Number).filter((a: number) => AGES.includes(a)) : [],
      hidden: !!p.hidden,
    },
  };
}

// Give a game to exactly these children of the family (and take it from the others).
async function setGameChildren(parentId: string, id: string, kind: string, childIds: string[]) {
  const children = await col('children');
  const field = kind === 'lesson' ? 'lessonIds' : 'gameIds', other = kind === 'lesson' ? 'gameIds' : 'lessonIds';
  for (const c of await children.find({ parentId })) {
    const list: string[] = (c[field] || []).filter((x: string) => x !== id);
    if (childIds.includes(c._id!)) list.push(id);
    await children.updateOne({ _id: c._id }, { $set: { [field]: list, [other]: (c[other] || []).filter((x: string) => x !== id), updatedAt: Date.now() } });
  }
}

const isOwner = async (parentId: string) => (await (await col('parents')).findOne({ _id: parentId }))?.role === 'owner';

export async function createGame(parentId: string, p: Record<string, any>) {
  const r = cleanGame(p);
  if ('error' in r) return { ok: false, error: r.error };
  if ((await (await col('games')).countDocuments({ parentId })) >= 300) return { ok: false, error: 'too-many' };
  const doc = await (await col('games')).insertOne({ ...r.doc, builtIn: false, parentId, createdAt: Date.now(), updatedAt: Date.now() });
  if (Array.isArray(p.childIds)) await setGameChildren(parentId, doc._id!, r.doc.kind, p.childIds.map(String));
  return { ok: true, id: doc._id };
}

// Parents edit their own games; built-in games can only be edited by the owner account.
export async function updateGame(parentId: string, id: string, p: Record<string, any>) {
  const games = await col('games');
  const g = await games.findOne({ _id: id });
  if (!g || !canUseGame(g, parentId)) return { ok: false, error: 'missing' };
  const kids = Array.isArray(p.childIds) ? p.childIds.map(String) : null;
  if (kids && Object.keys(p).length === 1) { await setGameChildren(parentId, id, g.kind, kids); return { ok: true }; } // only "who gets it"
  if (g.builtIn && !(await isOwner(parentId))) return { ok: false, error: 'built-in' };
  const r = cleanGame(p);
  if ('error' in r) return { ok: false, error: r.error };
  if (!g.builtIn) delete (r.doc as any).defaultAges;
  await games.updateOne({ _id: id }, { $set: { ...r.doc, updatedAt: Date.now() } });
  if (kids) await setGameChildren(parentId, id, r.doc.kind, kids);
  return { ok: true };
}

export async function deleteGame(parentId: string, id: string) {
  const games = await col('games');
  const g = await games.findOne({ _id: id });
  if (!g || g.builtIn || g.parentId !== parentId) return { ok: false };
  await setGameChildren(parentId, id, 'game', []);
  await setGameChildren(parentId, id, 'lesson', []);
  await games.deleteOne({ _id: id });
  return { ok: true };
}

export async function stats(parentId: string) {
  const day = today();
  const kids = await (await col('children')).find({ parentId });
  const name = Object.fromEntries(kids.map((k) => [k._id, k.name]));
  const games = await visibleGames(parentId);
  const gname = Object.fromEntries(games.map((g) => [g._id, g.title?.vi]));
  const sessions = await (await col('sessions')).find({ parentId, day });
  const perChild = kids.map((k) => {
    const s = sessions.filter((x) => x.childId === k._id);
    return { childId: k._id, name: k.name, minutes: Math.floor(s.reduce((n, x) => n + x.seconds, 0) / 60), stars: s.reduce((n, x) => n + x.stars, 0), plays: s.filter((x) => x.kind !== 'time').length };
  });
  const recent = (await (await col('sessions')).find({ parentId, kind: { $in: ['game', 'lesson'] } }, { sort: { at: -1 }, limit: 12 }))
    .map((s) => ({ child: name[s.childId] || '—', game: gname[s.gameId] || '—', stars: s.stars, correct: s.correct, total: s.total, at: s.at, kind: s.kind }));
  const artworks = (await (await col('artworks')).find({ parentId }, { sort: { at: -1 }, limit: 9 })).map((a) => ({ id: a._id, child: name[a.childId] || '', at: a.at, dataUrl: a.dataUrl }));
  return { day, perChild, recent, artworks };
}

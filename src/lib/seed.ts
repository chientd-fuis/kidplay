import 'server-only';
import bcrypt from 'bcryptjs';
import { rawCollection } from './db';
import { CATALOG } from './catalog';

export const AGES = [3, 4, 5, 6, 7, 8, 9, 10];

// First start: the owner account (username + password, can edit built-in games) and the
// built-in games and lessons. Families are created when parents sign in with Google.
export async function seed() {
  const parents = await rawCollection('parents');
  if ((await parents.countDocuments({ role: 'owner' })) === 0) {
    const username = process.env.ADMIN_USERNAME || 'bame';
    const password = process.env.ADMIN_INITIAL_PASSWORD || 'kidplay123';
    await parents.insertOne({ _id: 'owner', role: 'owner', username, name: 'Quản trị', email: null, passwordHash: await bcrypt.hash(password, 10), mustChangePassword: true, failed: 0, lockedUntil: 0, createdAt: Date.now() }).catch(() => {});
  }
  const games = await rawCollection('games');
  const existing = await games.find({ builtIn: true }, { projection: { _id: 1, order: 1 } });
  const have = new Set(existing.map((g) => g._id));
  const missing = CATALOG.map((g, order) => ({ g, order })).filter(({ g }) => !have.has('b-' + g.key));
  if (!missing.length) return;
  // Several servers may start at once (Vercel): only the one that takes this catalog version's lock adds games.
  const meta = await rawCollection('meta');
  try { await meta.insertOne({ _id: 'seed-' + CATALOG.length + '-' + missing.length, at: Date.now() }); } catch { return; }
  const now = Date.now();
  const added: { _id: string; kind: string; ages: number[] }[] = [];
  for (const { g, order } of missing) {
    try {
      await games.insertOne({
        _id: 'b-' + g.key, key: g.key, title: g.title, template: g.template, config: g.config, thumb: g.thumb,
        kind: g.kind, subject: g.subject, unit: g.unit || null, defaultAges: g.ages, order,
        builtIn: true, parentId: null, hidden: false, createdAt: now, updatedAt: now,
      });
      added.push({ _id: 'b-' + g.key, kind: g.kind, ages: g.ages });
    } catch { /* another server added it */ }
  }
  // Keep the built-ins in catalog order, so new lessons sit next to the ones they follow.
  for (const [i, g] of CATALOG.entries()) if (have.has('b-' + g.key)) await games.updateOne({ _id: 'b-' + g.key }, { $set: { order: i } });
  // Children who already exist get the new built-ins for their age, like a child created today would.
  if (!have.size) return; // first start: no children yet
  const children = await rawCollection('children');
  for (const c of await children.find({})) {
    const lessons = added.filter((a) => a.kind === 'lesson' && a.ages.includes(c.age)).map((a) => a._id).filter((id) => !(c.lessonIds || []).includes(id));
    const plays = added.filter((a) => a.kind === 'game' && a.ages.includes(c.age)).map((a) => a._id).filter((id) => !(c.gameIds || []).includes(id));
    if (lessons.length || plays.length) await children.updateOne({ _id: c._id }, { $set: { lessonIds: [...(c.lessonIds || []), ...lessons], gameIds: [...(c.gameIds || []), ...plays] } });
  }
}

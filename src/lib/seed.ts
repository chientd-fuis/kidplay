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
  if ((await games.countDocuments({ builtIn: true })) > 0) return;
  // Several servers may start at once (Vercel): only the one that creates this lock seeds.
  const meta = await rawCollection('meta');
  try { await meta.insertOne({ _id: 'seed', at: Date.now() }); } catch { return; }
  const now = Date.now();
  let order = 0;
  for (const g of CATALOG) {
    await games.insertOne({
      _id: 'b-' + g.key, key: g.key, title: g.title, template: g.template, config: g.config, thumb: g.thumb,
      kind: g.kind, subject: g.subject, unit: g.unit || null, defaultAges: g.ages, order: order++,
      builtIn: true, parentId: null, hidden: false, createdAt: now, updatedAt: now,
    });
  }
}

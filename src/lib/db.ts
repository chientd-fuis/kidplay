// Data layer. Uses MongoDB when MONGODB_URI is set; otherwise a small demo store kept in
// .data/demo-db.json so the app runs (and can be tried) without a database.
// Both backends expose the same tiny collection API below, with string _id values.
import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

export type Doc = Record<string, any> & { _id?: string };
type Filter = Record<string, any>;
type Update = { $set?: Doc; $inc?: Record<string, number>; $push?: Doc; $pull?: Doc };
type FindOpts = { sort?: Record<string, 1 | -1>; limit?: number; projection?: Record<string, 0 | 1> };

export interface Collection {
  find(filter?: Filter, opts?: FindOpts): Promise<Doc[]>;
  findOne(filter: Filter): Promise<Doc | null>;
  insertOne(doc: Doc): Promise<Doc>;
  insertMany(docs: Doc[]): Promise<void>;
  updateOne(filter: Filter, update: Update, opts?: { upsert?: boolean }): Promise<number>;
  deleteOne(filter: Filter): Promise<number>;
  deleteMany(filter: Filter): Promise<number>;
  countDocuments(filter?: Filter): Promise<number>;
}

export const COLLECTIONS = ['parents', 'children', 'games', 'sessions', 'progress', 'artworks', 'meta'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

const g = globalThis as any;

// ---------------------------------------------------------------- MongoDB backend
async function mongoCollection(name: CollectionName): Promise<Collection> {
  if (!g.__kpMongo) {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 10 });
    g.__kpMongo = client.connect().then(async (c) => {
      const db = c.db(process.env.MONGODB_DB || 'kidplay');
      await Promise.all([
        db.collection('sessions').createIndex({ childId: 1, day: 1 }),
        db.collection('sessions').createIndex({ parentId: 1, at: -1 }),
        db.collection('progress').createIndex({ childId: 1 }),
        db.collection('children').createIndex({ parentId: 1 }),
        db.collection('games').createIndex({ parentId: 1 }),
        db.collection('artworks').createIndex({ parentId: 1, at: -1 }),
        db.collection('parents').createIndex({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } }),
        db.collection('parents').createIndex({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: 'string' } } }),
      ]).catch(() => {});
      return db;
    }).catch((e: any) => { g.__kpMongo = null; throw e; }); // a failed connection is retried on the next request
  }
  const db = await g.__kpMongo;
  const c = db.collection(name);
  return {
    find: (f = {}, o = {}) => {
      let cur = c.find(f, o.projection ? { projection: o.projection } : undefined);
      if (o.sort) cur = cur.sort(o.sort);
      if (o.limit) cur = cur.limit(o.limit);
      return cur.toArray();
    },
    findOne: (f) => c.findOne(f),
    insertOne: async (d) => { const doc = { _id: randomUUID(), ...d }; await c.insertOne(doc); return doc; },
    insertMany: async (ds) => { if (ds.length) await c.insertMany(ds.map((d) => ({ _id: randomUUID(), ...d }))); },
    updateOne: async (f, u, o) => { const r = await c.updateOne(f, u, o); return r.matchedCount + (r.upsertedCount || 0); },
    deleteOne: async (f) => (await c.deleteOne(f)).deletedCount,
    deleteMany: async (f) => (await c.deleteMany(f)).deletedCount,
    countDocuments: (f = {}) => c.countDocuments(f),
  };
}

// ---------------------------------------------------------------- demo backend
const DEMO_FILE = process.env.DEMO_DB_FILE || path.join(process.cwd(), '.data', 'demo-db.json');

function matches(doc: Doc, filter: Filter): boolean {
  return Object.entries(filter).every(([k, cond]) => {
    const v = k.split('.').reduce((o, p) => (o == null ? o : o[p]), doc as any);
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && Object.keys(cond).some((x) => x.startsWith('$'))) {
      return Object.entries(cond).every(([op, arg]: [string, any]) => {
        switch (op) {
          case '$in': return (arg as any[]).some((a) => (Array.isArray(v) ? v.includes(a) : a === v));
          case '$nin': return !(arg as any[]).includes(v);
          case '$ne': return v !== arg;
          case '$gt': return v > arg;
          case '$gte': return v >= arg;
          case '$lt': return v < arg;
          case '$lte': return v <= arg;
          case '$exists': return (v !== undefined) === !!arg;
          default: throw new Error('demo db: unsupported operator ' + op);
        }
      });
    }
    return Array.isArray(v) && !Array.isArray(cond) ? v.includes(cond) : v === cond;
  });
}

function applyUpdate(doc: Doc, u: Update) {
  for (const [k, v] of Object.entries(u.$set || {})) doc[k] = v;
  for (const [k, v] of Object.entries(u.$inc || {})) doc[k] = (doc[k] || 0) + v;
  for (const [k, v] of Object.entries(u.$push || {})) (doc[k] = doc[k] || []).push(v);
  for (const [k, v] of Object.entries(u.$pull || {})) doc[k] = (doc[k] || []).filter((x: any) => x !== v);
}

async function demoStore(): Promise<Record<string, Doc[]>> {
  if (!g.__kpDemo) {
    g.__kpDemo = (async () => {
      try { return JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ DEMO_FILE, 'utf8')); } catch { return {}; }
    })();
  }
  return g.__kpDemo;
}
function saveDemo() {
  clearTimeout(g.__kpDemoTimer);
  g.__kpDemoTimer = setTimeout(async () => {
    const data = await demoStore();
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(DEMO_FILE), { recursive: true });
    await fs.writeFile(/*turbopackIgnore: true*/ DEMO_FILE, JSON.stringify(data));
  }, 200);
}
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

async function demoCollection(name: CollectionName): Promise<Collection> {
  const store = await demoStore();
  const rows = () => (store[name] = store[name] || []);
  return {
    async find(f = {}, o = {}) {
      let r = rows().filter((d) => matches(d, f));
      if (o.sort) {
        const keys = Object.entries(o.sort);
        r = [...r].sort((a, b) => { for (const [k, dir] of keys) { if (a[k] < b[k]) return -dir; if (a[k] > b[k]) return dir; } return 0; });
      }
      if (o.limit) r = r.slice(0, o.limit);
      return clone(r);
    },
    async findOne(f) { const d = rows().find((x) => matches(x, f)); return d ? clone(d) : null; },
    async insertOne(d) {
      const doc = { _id: randomUUID(), ...clone(d) };
      if (rows().some((x) => x._id === doc._id)) throw new Error('duplicate _id ' + doc._id); // same rule as MongoDB
      rows().push(doc); saveDemo(); return clone(doc);
    },
    async insertMany(ds) { ds.forEach((d) => rows().push({ _id: randomUUID(), ...clone(d) })); saveDemo(); },
    async updateOne(f, u, o) {
      let d = rows().find((x) => matches(x, f));
      if (!d && o?.upsert) { d = { _id: f._id || randomUUID(), ...Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v !== 'object')) }; rows().push(d); }
      if (!d) return 0;
      applyUpdate(d, u); saveDemo(); return 1;
    },
    async deleteOne(f) { const i = rows().findIndex((x) => matches(x, f)); if (i < 0) return 0; rows().splice(i, 1); saveDemo(); return 1; },
    async deleteMany(f) { const before = rows().length; store[name] = rows().filter((x) => !matches(x, f)); saveDemo(); return before - store[name].length; },
    async countDocuments(f = {}) { return rows().filter((d) => matches(d, f)).length; },
  };
}

export const isDemo = () => !process.env.MONGODB_URI;

export async function col(name: CollectionName): Promise<Collection> {
  await ensureSeed();
  return rawCollection(name);
}

// First start: create the parent account, the 8 age groups and the built-in games.
async function ensureSeed() {
  if (!g.__kpSeed) g.__kpSeed = import('./seed').then((m) => m.seed()).catch((e) => { g.__kpSeed = null; throw e; });
  await g.__kpSeed;
}

export function rawCollection(name: CollectionName): Promise<Collection> {
  // Checked per request, not at import, so `next build` on Vercel still works without the variable.
  if (isDemo() && process.env.VERCEL) throw new Error('KidPlay: set MONGODB_URI on Vercel (demo mode stores data in a local file, which Vercel does not keep).');
  return isDemo() ? demoCollection(name) : mongoCollection(name);
}

// Cloud copy of the save in the artifact's private per-person store (`db`, under data/users/<id>/),
// so progress survives closing the page, a new device, or a new version of the game.
// localStorage stays the fast local copy; this module only mirrors it.
import type { Save } from './Career';

type Snap = { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type DocRef = { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void> };
type DB = { doc(path: string): DocRef };
type User = { id(): Promise<string | null> };
type ClaudeRT = { use(name: string): Promise<unknown> };

let ref: DocRef | null = null;
let lastSent = '';
let pending: string | null = null;
let writing = false;
let timer = 0;
let ready = false;

/** Connect and read the cloud save. Resolves the cloud save when it is newer than `local`, else null. */
export async function cloudInit(local: Save | null): Promise<Save | null> {
  const rt = (window as unknown as { claude?: ClaudeRT }).claude;
  if (!rt?.use) return null;
  try {
    const [db, user] = await Promise.all([rt.use('db') as Promise<DB | null>, rt.use('user') as Promise<User | null>]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    ref = db.doc(`data/users/${id}/askar`);
    const snap = await Promise.race([ref.get(), new Promise<null>(r => setTimeout(() => r(null), 10000))]);
    ready = true;
    if (!snap || !snap.exists) return null;
    const body = snap.data() as { json?: string; savedAt?: number } | undefined;
    if (!body?.json) return null;
    const cloud = JSON.parse(body.json) as Save;
    lastSent = body.json;
    if (!local || (cloud.savedAt ?? 0) > (local.savedAt ?? 0)) return cloud;
  } catch { /* offline or not allowed: keep the local save only */ }
  return null;
}

async function flush(): Promise<void> {
  if (!ref || !ready || writing || pending === null || pending === lastSent) return;
  const json = pending; writing = true;
  try { await ref.set({ json, savedAt: Date.now() }); lastSent = json; }
  catch { /* view-only visitors and offline: the local copy still has it */ }
  finally { writing = false; if (pending !== lastSent) setTimeout(() => void flush(), 3000); }
}

/** Queue the save for the cloud: coalesced to one write every few seconds, or sent now. */
export function cloudPush(s: Save, now = false): void {
  pending = JSON.stringify(s);
  clearTimeout(timer);
  if (now) void flush();
  else timer = window.setTimeout(() => void flush(), 4000);
}

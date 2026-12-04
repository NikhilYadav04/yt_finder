// YouTube Data API v3 with a server API key (no user OAuth). Resolves a creator
// name to its channel avatar + subscriber count, cached forever in the database
// so each creator costs quota once (search.list = 100 units, channels.list = 1).
import "server-only";
import { rpc } from "./db";

export interface Channel {
  key: string;
  channel_id: string | null;
  title: string | null;
  avatar_url: string | null;
  subs: number | null;
}

const KEY = process.env.YOUTUBE_API_KEY;
const API = "https://www.googleapis.com/youtube/v3";
let quotaHitAt = 0;

export async function cachedChannels(keys: string[]): Promise<Map<string, Channel>> {
  const map = new Map<string, Channel>();
  if (!keys.length) return map;
  try {
    for (const c of await rpc<Channel[]>("rt_channel_get", { p_keys: keys.slice(0, 20) }, 2500)) map.set(c.key, c);
  } catch {
    /* no avatars, no problem */
  }
  return map;
}

async function lookup(name: string): Promise<Omit<Channel, "key"> | null> {
  const s = await fetch(`${API}/search?part=snippet&type=channel&maxResults=1&q=${encodeURIComponent(name)}&key=${KEY}`, {
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });
  if (s.status === 403) {
    quotaHitAt = Date.now();
    return null;
  }
  if (!s.ok) return null;
  const id: string | undefined = (await s.json()).items?.[0]?.id?.channelId;
  if (!id) return { channel_id: null, title: null, avatar_url: null, subs: null };
  const c = await fetch(`${API}/channels?part=snippet,statistics&id=${id}&key=${KEY}`, { signal: AbortSignal.timeout(3000), cache: "no-store" });
  if (!c.ok) return null;
  const ch = (await c.json()).items?.[0];
  return {
    channel_id: id,
    title: ch?.snippet?.title ?? null,
    avatar_url: ch?.snippet?.thumbnails?.medium?.url ?? ch?.snippet?.thumbnails?.default?.url ?? null,
    subs: ch?.statistics?.hiddenSubscriberCount ? null : Number(ch?.statistics?.subscriberCount) || null,
  };
}

/** Fill the cache for up to `max` uncached creators. Never throws. */
export async function resolveChannels(items: { key: string; name: string }[], max = 3): Promise<void> {
  if (!KEY || Date.now() - quotaHitAt < 60 * 60_000) return;
  try {
    const have = await cachedChannels(items.map((i) => i.key));
    const todo = items.filter((i) => !have.has(i.key)).slice(0, max);
    await Promise.all(
      todo.map(async (i) => {
        const r = await lookup(i.name).catch(() => null);
        if (!r) return;
        await rpc("rt_channel_put", { p_key: i.key, p_channel_id: r.channel_id, p_title: r.title, p_avatar_url: r.avatar_url, p_subs: r.subs }, 2500);
      }),
    );
  } catch {
    /* best effort */
  }
}

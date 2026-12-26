// Bluesky and Mastodon profiles publish public RSS feeds. A reader (or the Sources sheet) can add a
// profile by its address or handle, and Citizai reads it like any other feed: read-only, no sign-in,
// nothing posted. Bluesky: bsky.app/profile/<handle>/rss. Mastodon: <server>/@<user>.rss.

const HANDLE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const USER = /^[A-Za-z0-9_]+$/;

/** A Bluesky or Mastodon profile address or handle → its RSS feed address, or null for anything else. */
export function socialFeedUrl(input: string): string | null {
  const text = input.trim();
  // @user@server.social (Mastodon and other fediverse servers)
  const fedi = text.match(/^@?([A-Za-z0-9_]+)@([a-z0-9.-]+)$/i);
  if (fedi && HANDLE.test(fedi[2])) return `https://${fedi[2].toLowerCase()}/@${fedi[1]}.rss`;
  // @handle.bsky.social or @custom.domain (Bluesky), or a bare *.bsky.social handle
  const bsky = text.match(/^@([^@\s/]+)$/) ?? text.match(/^([^@\s/]+\.bsky\.social)$/i);
  if (bsky && HANDLE.test(bsky[1])) return `https://bsky.app/profile/${bsky[1].toLowerCase()}/rss`;
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.toLowerCase();
  if (host === "bsky.app" || host === "www.bsky.app") {
    const handle = url.pathname.match(/^\/profile\/([^/]+)/)?.[1];
    return handle && (HANDLE.test(handle) || /^did:plc:[a-z0-9]+$/.test(handle)) ? `https://bsky.app/profile/${handle.toLowerCase()}/rss` : null;
  }
  // Mastodon profile pages are <server>/@<user>. Sites that use the same pattern without RSS
  // (YouTube, Threads, TikTok, Medium) are left to normal feed discovery.
  const user = url.pathname.match(/^\/@([^/.]+)\/?$/)?.[1];
  if (user && USER.test(user) && !/(^|\.)(youtube|threads|tiktok|medium)\.(com|net)$/.test(host)) return `${url.origin}/@${user}.rss`;
  return null;
}

/** A headline for posts that have none (Bluesky and Mastodon items carry only text): the first sentence or so. */
export function titleFromText(text: string | null | undefined, max = 120): string | null {
  const plain = (text ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!plain) return null;
  if (plain.length <= max) return plain;
  const sentence = plain.slice(0, max).match(/^(.{40,}?[.!?])\s/)?.[1];
  if (sentence) return sentence;
  const cut = plain.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).trimEnd()}…`;
}

// UltrawideTube — turns whatever the user pasted into a clean YouTube URL.
// Loaded by index.html via <script src>, and by Node for tests.
//
// Returns { url, id, kind: 'video' | 'playlist' } on success,
// or      { error: 'human-readable reason' } on failure.

(function (root) {
  const ID_RE = /^[A-Za-z0-9_-]{11}$/;
  const YT_HOSTS = ['youtube.com', 'youtu.be', 'youtube-nocookie.com'];
  const EXAMPLE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

  // Query params worth keeping; everything else (si, feature, pp, utm_*…) is tracking noise.
  const KEEP = ['list', 'index', 't'];

  function buildWatchUrl(id, params) {
    const out = new URL('https://www.youtube.com/watch');
    out.searchParams.set('v', id);
    for (const k of KEEP) {
      const v = params.get(k);
      if (v) out.searchParams.set(k, v);
    }
    // Embed links use ?start=90 rather than ?t=90
    if (!out.searchParams.has('t') && params.get('start')) out.searchParams.set('t', params.get('start'));
    return out.toString();
  }

  function parseYouTubeInput(raw) {
    // Trim whitespace and stray quotes/angle brackets from copy-paste.
    let s = String(raw ?? '').trim().replace(/^[\s"'<]+|[\s"'>]+$/g, '');
    if (!s) return { error: `Paste a YouTube link (like ${EXAMPLE}) or an 11-character video ID.` };

    // Bare video ID, e.g. dQw4w9WgXcQ
    if (ID_RE.test(s)) return { kind: 'video', id: s, url: buildWatchUrl(s, new URLSearchParams()) };

    // Auto-prepend https:// (handles "youtube.com/...", "www.youtube.com/...", "//youtu.be/...")
    if (!/^[a-z][a-z\d+.-]*:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');

    let u;
    try { u = new URL(s); } catch {
      return { error: `That isn't a valid link. Please provide a full YouTube link like ${EXAMPLE}` };
    }

    const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    if (!YT_HOSTS.includes(host)) {
      return { error: `"${u.hostname}" isn't a YouTube address. Paste a youtube.com or youtu.be link.` };
    }

    // Some share links carry params after a # (e.g. #t=30s) — merge them in.
    const params = new URLSearchParams(u.search);
    if (u.hash.length > 1) {
      for (const [k, v] of new URLSearchParams(u.hash.slice(1))) if (!params.has(k)) params.set(k, v);
    }

    let candidate = null;
    if (host === 'youtu.be') {
      candidate = u.pathname.split('/').filter(Boolean)[0] || null;
    } else {
      candidate = params.get('v');
      if (!candidate) {
        const m = u.pathname.match(/^\/(?:embed|shorts|live|v|e)\/([^/?#]+)/i);
        if (m) candidate = m[1];
      }
    }

    if (!candidate) {
      const list = params.get('list');
      if (list) {
        return { kind: 'playlist', url: `https://www.youtube.com/playlist?list=${encodeURIComponent(list)}` };
      }
      return { error: `Missing video ID. Please provide a full YouTube link like ${EXAMPLE}` };
    }

    // Tolerate junk glued onto the ID (e.g. "dQw4w9WgXcQ%20" or "dQw4w9WgXcQ&feature").
    const idMatch = decodeURIComponent(candidate).match(/^[A-Za-z0-9_-]{11}/);
    if (!idMatch) {
      return { error: `"${candidate}" isn't a valid video ID — YouTube IDs are exactly 11 characters (letters, digits, - and _).` };
    }
    const id = idMatch[0];
    return { kind: 'video', id, url: buildWatchUrl(id, params) };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { parseYouTubeInput };
  else root.parseYouTubeInput = parseYouTubeInput;
})(typeof window !== 'undefined' ? window : globalThis);

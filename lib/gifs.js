// GIF search on KLIPY, the service Discord moved to. Everyone uses their own free key, so none is kept in this code.
// KLIPY's rules: load media straight from the links it returns, keep its order, never store or re-host copies.
'use strict';
const HOST = /^static\d?\.klipy\.com$/;
const ours = u => { try { const x = new URL(u); return x.protocol === 'https:' && HOST.test(x.hostname) && !x.port && !x.username; } catch { return false; } };
// Size and format, best first. WebM is a video: about a tenth of the same GIF's size, and unlike a GIF it can be paused.
const pick = (file, sizes, kinds) => { for (const s of sizes) for (const k of kinds) { const f = file[s] && file[s][k]; if (f && ours(f.url)) return f; } return null; };
function read(j) {
  const d = (j && j.data) || {}, items = [];
  for (const g of Array.isArray(d.data) ? d.data : []) {
    const f = g.file || g.files; if (!f || g.type === 'ad') continue;
    const thumb = pick(f, ['sm', 'xs', 'md'], ['webp', 'gif']), src = pick(f, ['md', 'hd', 'sm'], ['webm', 'mp4', 'webp', 'gif']), still = pick(f, ['md', 'sm', 'hd', 'xs'], ['jpg']); if (!thumb || !src) continue;
    items.push({ title: String(g.title || 'GIF').slice(0, 120), src: src.url, still: still ? still.url : null, thumb: thumb.url, ratio: Math.min(3, Math.max(.4, thumb.width / thumb.height || 1)) });
  }
  return { items, more: !!d.has_next };
}
const say = (m, code) => Object.assign(new Error(m), { code });
async function find(key, q, page = 1, get = fetch) {
  const words = String(q || '').trim().slice(0, 100), p = new URLSearchParams({ page, per_page: 24, content_filter: 'medium', format_filter: 'webp,webm,mp4,jpg', ...(words ? { q: words } : {}) }); let r, j;
  try { r = await get(`https://api.klipy.com/api/v1/${encodeURIComponent(key)}/gifs/${words ? 'search' : 'trending'}?${p}`, { signal: AbortSignal.timeout(12000) }); } catch { throw say('KLIPY did not answer. Check your internet and try again.'); }
  if (r.status === 429) throw say('That was a lot of searches. A new KLIPY key allows 100 an hour, so try again a little later.');
  if (r.status >= 500) throw say('KLIPY is having trouble right now. Try again in a minute.');
  try { j = await r.json(); } catch { j = null; }
  if (!r.ok || !j || j.result === false) throw say('KLIPY did not accept that key. Copy it again from the KLIPY page.', 'key');
  return read(j);
}
module.exports = { find, read, ours };

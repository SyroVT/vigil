// The two things Vigil looks up online: the weather (Open-Meteo) and synced words for the song playing (LRCLIB). No keys.
'use strict';
const { parseLrc } = require('./logic');
const UA = { 'user-agent': 'Vigil 1.0 (personal desktop app)' };
const get = async u => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
async function lyrics(m) {
  const q = new URLSearchParams({ track_name: m.title, artist_name: m.artist || '' });
  try { const j = await get(`https://lrclib.net/api/get?${q}${m.len ? `&duration=${Math.round(m.len)}` : ''}`); if (j.syncedLyrics) return parseLrc(j.syncedLyrics); } catch {}
  try { const l = await get(`https://lrclib.net/api/search?${q}`); const hit = l.filter(x => x.syncedLyrics).sort((a, b) => Math.abs(a.duration - m.len) - Math.abs(b.duration - m.len))[0]; if (hit && (!m.len || Math.abs(hit.duration - m.len) < 6)) return parseLrc(hit.syncedLyrics); } catch {}
  return [];
}
const WORDS = [[0, 'Clear', 'sun'], [2, 'Partly cloudy', 'cloud-sun'], [3, 'Cloudy', 'cloud'], [48, 'Fog', 'cloud-fog'], [57, 'Drizzle', 'cloud-drizzle'], [67, 'Rain', 'cloud-rain'], [77, 'Snow', 'snowflake'], [82, 'Showers', 'cloud-rain'], [86, 'Snow showers', 'snowflake'], [99, 'Thunderstorm', 'cloud-lightning']];
const word = c => WORDS.find(w => c <= w[0]) || WORDS[2];
async function weather(c) {
  const j = await get(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,precipitation_probability&daily=temperature_2m_max,temperature_2m_min&forecast_hours=6&forecast_days=1&timezone=auto`);
  const w = word(j.current.weather_code);
  return { city: c.name, temp: Math.round(j.current.temperature_2m), text: w[1], icon: w[2] === 'sun' && !j.current.is_day ? 'moon' : w[2], hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), hours: j.hourly.time.map((t, i) => ({ h: t.slice(11, 13), t: Math.round(j.hourly.temperature_2m[i]), rain: j.hourly.precipitation_probability[i] })) };
}
async function places(q) { const j = await get(`https://geocoding-api.open-meteo.com/v1/search?count=5&name=${encodeURIComponent(q)}`); return (j.results || []).map(r => ({ name: r.name, where: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude })); }
module.exports = { lyrics, weather, places };

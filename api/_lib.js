// Utilitas bersama (file berawalan _ tidak menjadi route di Vercel).
import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

let _sql = null;
export function db() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw Object.assign(new Error('DATABASE_URL belum diatur di Vercel.'), { publik: true });
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}
export function _setDb(fake) { _sql = fake; }

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
export const fail = (res, status, pesan) => send(res, status, { ok: false, pesan });

export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}
export function wrap(fn) {
  return async (req, res) => {
    try { await fn(req, res); } catch (e) {
      console.error(e);
      fail(res, 500, e.publik ? e.message : 'Terjadi kesalahan di server. Coba lagi sebentar.');
    }
  };
}

export function teks(v, maks = 200) {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, maks);
  return t || null;
}
export function tahun(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1800 && n <= 2100 ? n : null;
}
export function koordinat(lat, lng) {
  const a = Number(lat); const b = Number(lng);
  if (lat === '' || lat == null || lng === '' || lng == null || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (a < -90 || a > 90 || b < -180 || b > 180) return null;
  return { lat: Math.round(a * 1e6) / 1e6, lng: Math.round(b * 1e6) / 1e6 };
}
export function pasangan(v) {
  const arr = Array.isArray(v) ? v : [];
  return arr.map(p => ({ nama: teks(p?.nama, 150), wafat: !!p?.wafat })).filter(p => p.nama).slice(0, 6);
}

// Kolom anggota yang boleh diusulkan keluarga / diubah lewat usulan.
export const KOLOM_USUL = ['nama', 'jk', 'tahun_lahir', 'wafat', 'pasangan', 'alamat', 'telepon'];
export function rapikan(a = {}) {
  return {
    nama: teks(a.nama, 150),
    jk: a.jk === 'L' || a.jk === 'P' ? a.jk : null,
    tahun_lahir: tahun(a.tahun_lahir),
    wafat: !!a.wafat,
    pasangan: pasangan(a.pasangan),
    alamat: teks(a.alamat, 300),
    telepon: teks(a.telepon, 80),
  };
}
// Foto: terima data URL / base64 JPEG yang sudah diperkecil di peramban.
export function jpeg(v, maks) {
  const d = String(v || '').replace(/^data:image\/jpeg;base64,/, '').replace(/\s/g, '');
  if (!/^\/9j\/[A-Za-z0-9+/]+=*$/.test(d)) return null;
  if (d.length > maks) throw Object.assign(new Error('Foto terlalu besar.'), { publik: true });
  return d;
}
export function fotoBersih(f = {}) {
  const data = jpeg(f.data, 700000);
  if (!data) return null;
  return { data, kecil: jpeg(f.kecil, 120000), pos: posBersih(f.pos), keterangan: teks(f.keterangan, 200) };
}
export const posBersih = (p) => (/^\d{1,3}% \d{1,3}%( \d(\.\d{1,2})?)?$/.test(String(p || '')) ? p : '50% 30% 1');
export const samaNilai = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);

function samaAman(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
// Kode akses keluarga (opsional). Jika ACCESS_CODE diatur, data hanya bisa dibaca dengan kode itu.
export function bolehBaca(req) {
  const kode = process.env.ACCESS_CODE;
  if (!kode) return true;
  // Header x-kode, atau ?k= untuk <img> yang tidak bisa mengirim header.
  const k = req.headers['x-kode'] || new URL(req.url || '/', 'http://x').searchParams.get('k') || '';
  return samaAman(k, kode) || isAdmin(req);
}
export function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  return samaAman(req.headers['x-admin'] || '', pw);
}

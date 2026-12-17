// GET /api/bacaan            — daftar bacaan (tanpa isi)
// GET /api/bacaan?slug=<s>   — satu bacaan lengkap
import { db, send, fail, wrap, bolehBaca } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'GET') return fail(res, 405, 'Metode tidak didukung.');
  if (!bolehBaca(req)) return send(res, 401, { ok: false, perluKode: true, pesan: 'Masukkan kode keluarga.' });
  const slug = new URL(req.url, 'http://x').searchParams.get('slug');
  const sql = db();
  if (!slug) {
    const rows = await sql`SELECT slug, judul, sub, urut, diubah FROM bacaan ORDER BY urut, judul`;
    return send(res, 200, { ok: true, bacaan: rows });
  }
  const [b] = await sql`SELECT slug, judul, sub, isi, diubah FROM bacaan WHERE slug=${String(slug).slice(0, 60)}`;
  if (!b) return fail(res, 404, 'Bacaan tidak ditemukan.');
  send(res, 200, { ok: true, bacaan: b });
});

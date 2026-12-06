// GET /api/foto?id=<anggota>&v=<versi>[&kecil=1][&k=<kode keluarga>] — foto profil JPEG (kecil=1: potongan avatar).
import { db, fail, wrap, bolehBaca } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'GET') return fail(res, 405, 'Metode tidak didukung.');
  if (!bolehBaca(req)) return fail(res, 401, 'Masukkan kode keluarga.');
  const q = new URL(req.url, 'http://x').searchParams;
  const id = Number(q.get('id'));
  if (!Number.isInteger(id) || id < 1) return fail(res, 400, 'id tidak valid.');
  const [f] = q.get('kecil')
    ? await db()`SELECT COALESCE(kecil, data) AS data FROM foto WHERE anggota_id=${id}`
    : await db()`SELECT data FROM foto WHERE anggota_id=${id}`;
  if (!f) return fail(res, 404, 'Foto tidak ada.');
  const buf = Buffer.from(f.data, 'base64');
  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Content-Length', buf.length);
  // URL memuat ?v=<waktu diubah>, jadi aman di-cache lama; private karena data keluarga.
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  res.end(buf);
});

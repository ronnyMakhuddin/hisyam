// GET /api/data — seluruh anggota silsilah (pohon dibangun di peramban).
import { db, send, fail, wrap, bolehBaca } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'GET') return fail(res, 405, 'Metode tidak didukung.');
  const perluKode = !!process.env.ACCESS_CODE;
  if (!bolehBaca(req)) return send(res, 401, { ok: false, perluKode: true, pesan: 'Masukkan kode keluarga.' });
  const rows = await db()`SELECT id, parent_id, urut, nama, jk, tahun_lahir, wafat, ibu, pasangan, alamat, telepon, catatan,
                                lat, lng, wilayah, lokasi_perkiraan
                         FROM anggota ORDER BY parent_id NULLS FIRST, urut, id`;
  const info = await db()`SELECT kunci, nilai FROM info`;
  send(res, 200, { ok: true, perluKode, anggota: rows, info: Object.fromEntries(info.map(r => [r.kunci, r.nilai])) });
});

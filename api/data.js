// GET /api/data — seluruh anggota silsilah (pohon dibangun di peramban).
import { db, send, fail, wrap, bolehBaca } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'GET') return fail(res, 405, 'Metode tidak didukung.');
  const perluKode = !!process.env.ACCESS_CODE;
  if (!bolehBaca(req)) return send(res, 401, { ok: false, perluKode: true, pesan: 'Masukkan kode keluarga.' });
  const rows = await db()`SELECT a.id, a.parent_id, a.urut, a.nama, a.jk, a.tahun_lahir, a.wafat, a.ibu, a.pasangan, a.alamat, a.telepon, a.catatan,
                                a.lat, a.lng, a.wilayah, a.lokasi_perkiraan,
                                extract(epoch FROM f.diubah)::bigint AS foto_v, f.pos AS foto_pos, f.keterangan AS foto_ket
                         FROM anggota a LEFT JOIN foto f ON f.anggota_id = a.id
                         ORDER BY a.parent_id NULLS FIRST, a.urut, a.id`;
  const info = await db()`SELECT kunci, nilai FROM info`;
  send(res, 200, { ok: true, perluKode, anggota: rows, info: Object.fromEntries(info.map(r => [r.kunci, r.nilai])) });
});

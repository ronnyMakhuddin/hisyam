// POST /api/usulan — keluarga mengirim koreksi / tambahan data. Ditinjau admin.
import { db, send, fail, wrap, body, teks, bolehBaca, koordinat } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'Metode tidak didukung.');
  if (!bolehBaca(req)) return fail(res, 401, 'Masukkan kode keluarga.');
  const b = await body(req);
  if (b.situs) return send(res, 200, { ok: true }); // jebakan bot (kolom tersembunyi)
  const pengirim = teks(b.pengirim, 120);
  const isi = String(b.isi ?? '').replace(/\r/g, '').trim().slice(0, 3000);
  const jenis = ['koreksi', 'tambah', 'lokasi', 'lainnya'].includes(b.jenis) ? b.jenis : 'koreksi';
  const anggotaId = Number.isInteger(Number(b.anggota_id)) && Number(b.anggota_id) > 0 ? Number(b.anggota_id) : null;
  if (!pengirim) return fail(res, 400, 'Nama pengirim wajib diisi.');
  if (isi.length < 5) return fail(res, 400, 'Isi usulan terlalu pendek.');
  const [{ n }] = await db()`SELECT count(*)::int AS n FROM usulan WHERE dibuat > now() - interval '1 hour'`;
  if (n > 60) return fail(res, 429, 'Terlalu banyak usulan masuk. Coba lagi nanti.');
  const k = koordinat(b.lat, b.lng);
  if (jenis === 'lokasi' && (!k || !anggotaId)) return fail(res, 400, 'Pilih anggota dan lokasinya.');
  await db()`INSERT INTO usulan (anggota_id, jenis, pengirim, kontak, isi, lat, lng)
             VALUES (${anggotaId}, ${jenis}, ${pengirim}, ${teks(b.kontak, 120)}, ${isi}, ${k?.lat ?? null}, ${k?.lng ?? null})`;
  send(res, 201, { ok: true, pesan: 'Terima kasih, usulan sudah terkirim dan akan ditinjau pengurus.' });
});

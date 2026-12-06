// POST /api/usulan — keluarga mengirim usulan terstruktur. Pengurus cukup menyetujui / menolak;
// perubahan diterapkan otomatis saat disetujui (lihat api/admin.js aksi 'setujui').
//   jenis 'koreksi' : { anggota_id, ubah: {nama, jk, tahun_lahir, wafat, pasangan, alamat, telepon} }
//   jenis 'tambah'  : { anggota_id (orang tua), anak: {...kolom yang sama} }
//   jenis 'lokasi'  : { anggota_id, lat, lng }
//   jenis 'foto'    : { anggota_id, foto: {data (JPEG base64), pos} }
//   jenis 'lainnya' : { isi } — hanya pesan teks
import { db, send, fail, wrap, body, teks, bolehBaca, koordinat, rapikan, samaNilai, KOLOM_USUL, fotoBersih } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'Metode tidak didukung.');
  if (!bolehBaca(req)) return fail(res, 401, 'Masukkan kode keluarga.');
  const b = await body(req);
  if (b.situs) return send(res, 200, { ok: true }); // jebakan bot (kolom tersembunyi)
  const sql = db();
  const pengirim = teks(b.pengirim, 120);
  const catatan = String(b.isi ?? '').replace(/\r/g, '').trim().slice(0, 3000);
  const jenis = ['koreksi', 'tambah', 'lokasi', 'foto', 'lainnya'].includes(b.jenis) ? b.jenis : 'lainnya';
  const anggotaId = Number.isInteger(Number(b.anggota_id)) && Number(b.anggota_id) > 0 ? Number(b.anggota_id) : null;
  if (!pengirim) return fail(res, 400, 'Nama pengirim wajib diisi.');
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM usulan WHERE dibuat > now() - interval '1 hour'`;
  if (n > 60) return fail(res, 429, 'Terlalu banyak usulan masuk. Coba lagi nanti.');

  let data = null; let lat = null; let lng = null;
  if (jenis !== 'lainnya') {
    if (!anggotaId) return fail(res, 400, 'Pilih anggota keluarga dulu.');
    const [cur] = await sql`SELECT id, nama, jk, tahun_lahir, wafat, pasangan, alamat, telepon FROM anggota WHERE id=${anggotaId}`;
    if (!cur) return fail(res, 400, 'Anggota tidak ditemukan.');
    if (jenis === 'koreksi') {
      const baru = rapikan({ ...cur, ...(b.ubah || {}) });
      const ubah = {}; const lama = {};
      for (const k of KOLOM_USUL) {
        if (!(k in (b.ubah || {}))) continue;
        if (k === 'nama' && !baru.nama) return fail(res, 400, 'Nama tidak boleh kosong.');
        if (!samaNilai(baru[k], cur[k])) { ubah[k] = baru[k]; lama[k] = cur[k]; }
      }
      if (!Object.keys(ubah).length) return fail(res, 400, 'Belum ada data yang diubah.');
      data = { ubah, lama };
    } else if (jenis === 'tambah') {
      const anak = rapikan(b.anak);
      if (!anak.nama) return fail(res, 400, 'Nama anak wajib diisi.');
      data = { anak };
    } else if (jenis === 'foto') {
      const f = fotoBersih(b.foto);
      if (!f) return fail(res, 400, 'Pilih fotonya dulu.');
      data = { foto: { data: f.data, kecil: f.kecil, pos: f.pos } };
    } else {
      const k = koordinat(b.lat, b.lng);
      if (!k) return fail(res, 400, 'Tentukan lokasinya dulu.');
      lat = k.lat; lng = k.lng; data = { lat, lng };
    }
  } else if (catatan.length < 5) return fail(res, 400, 'Isi pesan terlalu pendek.');

  await sql`INSERT INTO usulan (anggota_id, jenis, pengirim, kontak, isi, lat, lng, data)
            VALUES (${anggotaId}, ${jenis}, ${pengirim}, ${teks(b.kontak, 120)}, ${catatan || '-'}, ${lat}, ${lng}, ${data ? JSON.stringify(data) : null}::jsonb)`;
  send(res, 201, { ok: true, pesan: 'Terima kasih, usulan terkirim. Data akan berubah setelah diverifikasi pengurus.' });
});

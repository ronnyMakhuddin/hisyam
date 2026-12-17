// POST /api/admin — aksi pengurus (header x-admin = ADMIN_PASSWORD).
import { db, send, fail, wrap, body, teks, tahun, pasangan, isAdmin, koordinat, rapikan, fotoBersih, posBersih, jpeg } from './_lib.js';

export default wrap(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'Metode tidak didukung.');
  if (!process.env.ADMIN_PASSWORD) return fail(res, 503, 'ADMIN_PASSWORD belum diatur di Vercel.');
  if (!isAdmin(req)) return fail(res, 401, 'Kata sandi pengurus salah.');
  const b = await body(req);
  const sql = db();

  switch (b.aksi) {
    case 'cek':
      return send(res, 200, { ok: true });

    case 'simpan': {
      const a = b.anggota || {};
      const nama = teks(a.nama, 150);
      if (!nama) return fail(res, 400, 'Nama wajib diisi.');
      const jk = a.jk === 'L' || a.jk === 'P' ? a.jk : null;
      const urut = Math.max(1, Math.min(99, Math.round(Number(a.urut)) || 1));
      const v = {
        nama, jk, urut, tahun_lahir: tahun(a.tahun_lahir), wafat: !!a.wafat, ibu: teks(a.ibu, 120),
        pasangan: JSON.stringify(pasangan(a.pasangan)), alamat: teks(a.alamat, 300), telepon: teks(a.telepon, 80),
        catatan: a.catatan ? String(a.catatan).trim().slice(0, 2000) || null : null,
        wilayah: teks(a.wilayah, 80),
      };
      const k = koordinat(a.lat, a.lng);
      // Titik dianggap perkiraan hanya bila koordinat tidak diubah dari nilai lama yang memang perkiraan.
      let perkiraan = false;
      if (a.id && k) {
        const [lama] = await sql`SELECT lat, lng, lokasi_perkiraan FROM anggota WHERE id=${Number(a.id)}`;
        perkiraan = !!(lama && lama.lokasi_perkiraan && lama.lat === k.lat && lama.lng === k.lng);
      }
      if (a.id) {
        const [row] = await sql`UPDATE anggota SET nama=${v.nama}, jk=${v.jk}, urut=${v.urut}, tahun_lahir=${v.tahun_lahir},
            wafat=${v.wafat}, ibu=${v.ibu}, pasangan=${v.pasangan}::jsonb, alamat=${v.alamat}, telepon=${v.telepon},
            catatan=${v.catatan}, lat=${k?.lat ?? null}, lng=${k?.lng ?? null}, wilayah=${v.wilayah},
            lokasi_perkiraan=${perkiraan}, diubah=now() WHERE id=${Number(a.id)} RETURNING id`;
        if (!row) return fail(res, 404, 'Anggota tidak ditemukan.');
        return send(res, 200, { ok: true, id: row.id });
      }
      const parentId = Number(a.parent_id);
      if (!Number.isInteger(parentId) || parentId < 1) return fail(res, 400, 'Orang tua wajib dipilih.');
      const [p] = await sql`SELECT id FROM anggota WHERE id=${parentId}`;
      if (!p) return fail(res, 400, 'Orang tua tidak ditemukan.');
      const [row] = await sql`INSERT INTO anggota (parent_id, urut, nama, jk, tahun_lahir, wafat, ibu, pasangan, alamat, telepon, catatan, lat, lng, wilayah)
          VALUES (${parentId}, ${v.urut}, ${v.nama}, ${v.jk}, ${v.tahun_lahir}, ${v.wafat}, ${v.ibu}, ${v.pasangan}::jsonb,
                  ${v.alamat}, ${v.telepon}, ${v.catatan}, ${k?.lat ?? null}, ${k?.lng ?? null}, ${v.wilayah}) RETURNING id`;
      return send(res, 201, { ok: true, id: row.id });
    }

    case 'hapus': {
      const id = Number(b.id);
      const [{ n }] = await sql`SELECT count(*)::int AS n FROM anggota WHERE parent_id=${id}`;
      if (n > 0) return fail(res, 400, 'Tidak bisa dihapus: anggota ini masih punya keturunan. Hapus/pindahkan anaknya dulu.');
      const [row] = await sql`DELETE FROM anggota WHERE id=${id} AND parent_id IS NOT NULL RETURNING id`;
      if (!row) return fail(res, 404, 'Anggota tidak ditemukan.');
      return send(res, 200, { ok: true });
    }

    case 'usulan': {
      // Data foto hanya dikirim untuk usulan yang belum diputus, agar daftar tetap ringan.
      const rows = await sql`SELECT u.id, u.anggota_id, u.jenis, u.pengirim, u.kontak, u.isi, u.status, u.lat, u.lng, u.diputus, u.dibuat,
                                    CASE WHEN u.status='baru' THEN u.data ELSE u.data - 'foto' END AS data, a.nama AS anggota_nama FROM usulan u LEFT JOIN anggota a ON a.id=u.anggota_id
                             ORDER BY (u.status='baru') DESC, u.dibuat DESC LIMIT 300`;
      return send(res, 200, { ok: true, usulan: rows });
    }

    case 'status_usulan': {
      const st = ['baru', 'selesai', 'ditolak'].includes(b.status) ? b.status : 'selesai';
      // Hanya untuk pesan teks ('lainnya'); usulan data diputus lewat 'setujui' / 'tolak'.
      await sql`UPDATE usulan SET status=${st} WHERE id=${Number(b.id)}`;
      return send(res, 200, { ok: true });
    }

    case 'setujui':
    case 'terapkan_lokasi': {
      // Pengurus hanya memverifikasi: isi usulan diterapkan apa adanya.
      const [u] = await sql`SELECT * FROM usulan WHERE id=${Number(b.id)}`;
      if (!u) return fail(res, 404, 'Usulan tidak ditemukan.');
      if (u.status !== 'baru') return fail(res, 400, 'Usulan ini sudah diputuskan.');
      const d = u.data || {};
      if (u.jenis === 'koreksi' && d.ubah) {
        const [cur] = await sql`SELECT nama, jk, tahun_lahir, wafat, pasangan, alamat, telepon FROM anggota WHERE id=${u.anggota_id}`;
        if (!cur) return fail(res, 400, 'Anggota yang dikoreksi sudah tidak ada.');
        const v = rapikan({ ...cur, ...d.ubah });
        await sql`UPDATE anggota SET nama=${v.nama}, jk=${v.jk}, tahun_lahir=${v.tahun_lahir}, wafat=${v.wafat},
                  pasangan=${JSON.stringify(v.pasangan)}::jsonb, alamat=${v.alamat}, telepon=${v.telepon}, diubah=now()
                  WHERE id=${u.anggota_id}`;
      } else if (u.jenis === 'tambah' && d.anak) {
        const [p] = await sql`SELECT id FROM anggota WHERE id=${u.anggota_id}`;
        if (!p) return fail(res, 400, 'Orang tua pada usulan ini sudah tidak ada.');
        const v = rapikan(d.anak);
        await sql`INSERT INTO anggota (parent_id, urut, nama, jk, tahun_lahir, wafat, pasangan, alamat, telepon)
                  VALUES (${u.anggota_id}, (SELECT COALESCE(max(urut), 0) + 1 FROM anggota WHERE parent_id=${u.anggota_id}),
                          ${v.nama}, ${v.jk}, ${v.tahun_lahir}, ${v.wafat}, ${JSON.stringify(v.pasangan)}::jsonb, ${v.alamat}, ${v.telepon})`;
      } else if (u.jenis === 'foto' && d.foto && u.anggota_id) {
        const f = fotoBersih(d.foto);
        if (!f) return fail(res, 400, 'Foto pada usulan ini tidak terbaca.');
        await sql`INSERT INTO foto (anggota_id, data, kecil, pos) VALUES (${u.anggota_id}, ${f.data}, ${f.kecil}, ${f.pos})
                  ON CONFLICT (anggota_id) DO UPDATE SET data=EXCLUDED.data, kecil=EXCLUDED.kecil, pos=EXCLUDED.pos, diubah=now()`;
      } else if (u.jenis === 'lokasi' && u.lat != null && u.anggota_id) {
        await sql`UPDATE anggota SET lat=${u.lat}, lng=${u.lng}, lokasi_perkiraan=FALSE, diubah=now() WHERE id=${u.anggota_id}`;
      } else {
        return fail(res, 400, 'Usulan ini hanya berupa pesan. Tandai selesai setelah ditindaklanjuti.');
      }
      await sql`UPDATE usulan SET status='disetujui', diputus=now() WHERE id=${u.id}`;
      return send(res, 200, { ok: true });
    }

    case 'foto': {
      const id = Number(b.id);
      const f = fotoBersih(b.foto);
      if (!f) return fail(res, 400, 'Foto harus berupa JPEG.');
      const [a] = await sql`SELECT id FROM anggota WHERE id=${id}`;
      if (!a) return fail(res, 404, 'Anggota tidak ditemukan.');
      await sql`INSERT INTO foto (anggota_id, data, kecil, pos, keterangan) VALUES (${id}, ${f.data}, ${f.kecil}, ${f.pos}, ${f.keterangan})
                ON CONFLICT (anggota_id) DO UPDATE SET data=EXCLUDED.data, kecil=EXCLUDED.kecil, pos=EXCLUDED.pos, keterangan=EXCLUDED.keterangan, diubah=now()`;
      return send(res, 200, { ok: true });
    }

    case 'foto_atur': // ubah potongan avatar / keterangan tanpa mengganti foto
      await sql`UPDATE foto SET pos=${posBersih(b.pos)}, kecil=COALESCE(${jpeg(b.kecil, 120000)}, kecil), keterangan=${teks(b.keterangan, 200)}, diubah=now()
                WHERE anggota_id=${Number(b.id)}`;
      return send(res, 200, { ok: true });

    case 'hapus_foto':
      await sql`DELETE FROM foto WHERE anggota_id=${Number(b.id)}`;
      return send(res, 200, { ok: true });

    case 'simpan_bacaan': {
      const slug = String(b.slug || '').slice(0, 60);
      const isi = String(b.isi ?? '').replace(/\r/g, '').slice(0, 200000);
      if (!isi.trim()) return fail(res, 400, 'Isi bacaan tidak boleh kosong.');
      const [row] = await sql`UPDATE bacaan SET isi=${isi}, judul=COALESCE(${teks(b.judul, 120)}, judul), diubah=now() WHERE slug=${slug} RETURNING slug`;
      if (!row) return fail(res, 404, 'Bacaan tidak ditemukan.');
      return send(res, 200, { ok: true });
    }

    case 'tolak':
      await sql`UPDATE usulan SET status='ditolak', diputus=now() WHERE id=${Number(b.id)} AND status='baru'`;
      return send(res, 200, { ok: true });

    default:
      return fail(res, 400, 'Aksi tidak dikenal.');
  }
});

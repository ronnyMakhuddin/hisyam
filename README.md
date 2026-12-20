# Silsilah Bani KH. Hisyam bin H. Basri

Aplikasi web silsilah keluarga besar (dzurriyah) KH. Hisyam bin H. Basri, Catakgayam Mojowarno Jombang.
Data awal diambil dari buku *Silsilah Bani H. Hisyam bin Basri* (Reuni ke-2, 2026).

- Frontend: HTML + CSS + JavaScript murni (`index.html`, `assets/`), mobile-first. Desain: `DESIGN.md`.
- Backend: Vercel Serverless Functions (`api/`), Node 20.
- Database: Neon Postgres, database **`silsilah`** (`@neondatabase/serverless`).

## Fitur

| Alamat | Isi |
|---|---|
| `/#/` | Beranda: statistik dan 9 bani |
| `/#/pohon` · `/#/pohon/<id>` | Pohon keluarga bertingkat, filter per bani, buka/tutup cabang |
| `/#/cari` | Cari nama anggota, pasangan, atau NIK; filter generasi |
| `/#/p/<id>` | Profil: NIK, generasi, orang tua, pasangan, alamat, telepon (tautan WA), anak, saudara |
| `/#/hubungan` | Cek hubungan kekerabatan dua anggota (sepupu, mindoan, keponakan, dll.) + leluhur bersama |
| `/peta.html` | **Peta sebaran Bani** (gaya mapmu): pin per keluarga berwarna per bani, filter bani/wilayah/generasi, statistik per kabupaten/kota, kirim lokasi rumah (ditinjau pengurus) |
| Unduh PDF | **Buku silsilah PDF** (A4): sampul, daftar isi, riwayat KH. Hisyam, daftar setiap bani dengan NIK, foto, pengurus. Seluruh keluarga atau satu bani; alamat/telepon dan Kumpulan Aurod & Sholawat opsional. Tombol di Beranda dan di Pohon |
| `/#/tentang` | Biografi singkat, cara membaca NIK, lokasi penting, susunan pengurus |
| `/#/admin` | Pengurus: tambah/ubah/hapus anggota, tinjau usulan keluarga |

Keluarga mengirim **usulan terstruktur** dari setiap profil: koreksi data (isian yang sama dengan data asli), tambah anak, lokasi rumah (dari peta), atau pesan. Pengurus di `/#/admin` cukup **memverifikasi**: melihat perbandingan *sekarang → usulan*, lalu tekan **Setujui & terapkan** (data berubah otomatis) atau **Tolak**.

Database lama perlu kolom baru: `ALTER TABLE usulan ADD COLUMN IF NOT EXISTS data JSONB, ADD COLUMN IF NOT EXISTS diputus TIMESTAMPTZ;` (sudah ada di `db/schema.sql`).

**Foto profil.** Setiap anggota bisa punya satu foto (disimpan di tabel `foto` di Neon, bukan di repo). Pengurus menekan **Foto** di profil untuk mengunggah, mengetuk wajah, dan mengatur zoom potongan avatar. Keluarga memakai **Usulkan foto**, yang juga harus disetujui pengurus.
NIK dihitung otomatis dari urutan anak (`urut`), sama dengan cara baca di buku.

Titik peta awal adalah **perkiraan per desa/kecamatan** dari alamat di buku (`lokasi_perkiraan = TRUE`). Lokasi persis bisa diisi pengurus
(form Ubah → Lokasi di peta, ada tombol *Cari dari alamat*) atau dikirim keluarga lewat *Kirim lokasi saya* di peta lalu diterapkan pengurus.
Peta memakai Leaflet + OpenFreeMap tanpa API key (`assets/basemap.js`, `assets/vendor/`).

## Deploy ke Vercel

1. Vercel → **Add New → Project** → impor repo ini (Framework Preset **Other**, tanpa build command).
2. **Settings → Environment Variables**:
   - `DATABASE_URL` — string koneksi Neon ke database **`silsilah`** (Neon Console → Connect → pilih database `silsilah`).
   - `ADMIN_PASSWORD` — kata sandi pengurus.
   - `ACCESS_CODE` — *(disarankan)* kode keluarga; bila diisi, data hanya tampil setelah kode dimasukkan.
3. **Redeploy**. Setiap push ke `main` akan ter-deploy otomatis.

Skema ada di `db/schema.sql`. **Data keluarga tidak disimpan di repo ini** (repo publik) — data sudah dimuat langsung ke Neon.
`scripts/parse_pdf.py` dan `scripts/tosql.mjs` adalah alat yang dipakai untuk mengekstrak data dari PDF buku.

## Pengembangan lokal

```bash
npm install
node test/devserver.mjs            # http://localhost:3000 dengan data contoh (kata sandi pengurus: pengurus)
```


**Kumpulan Aurod & Sholawat.** Halaman `#/bacaan` menampilkan Faydhur Robbi, Kumpulan Aurod Bani KH. Hisyam, dan Sholawat yang ditulis ulang. Teksnya disimpan di tabel `bacaan` di Neon (bukan di repo). Pengurus bisa memperbaiki salah ketik lewat tombol **Ubah teks** di halaman bacaan. Format isi: `# Judul bagian`, `## Sub judul`, `> keterangan`, `- butir`, selain itu baris Arab; `×٣` menjadi lencana jumlah bacaan.

**Buku silsilah PDF.** Dibuat di peramban dari data terbaru (`assets/buku.js`, jsPDF + AutoTable di `assets/vendor/`, dimuat hanya saat tombol unduh ditekan), jadi tidak ada beban tambahan di server. Teks Arab bacaan digambar di kanvas peramban dengan huruf Amiri (harakat tetap rapi) lalu ditempel sebagai gambar JPEG, sehingga buku dengan aurod sekitar 5 MB.

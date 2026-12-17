-- Skema database `silsilah` (Neon Postgres)
CREATE TABLE IF NOT EXISTS anggota (
  id          SERIAL PRIMARY KEY,
  parent_id   INTEGER REFERENCES anggota(id) ON DELETE RESTRICT,
  urut        INTEGER NOT NULL DEFAULT 1,          -- nomor urut di antara saudara (dipakai untuk NIK)
  nama        TEXT NOT NULL,
  jk          CHAR(1) CHECK (jk IN ('L','P')),
  tahun_lahir INTEGER,
  wafat       BOOLEAN NOT NULL DEFAULT FALSE,
  ibu         TEXT,                                -- nama ibu bila perlu dibedakan (mis. anak KH. Hisyam)
  pasangan    JSONB NOT NULL DEFAULT '[]',         -- [{ "nama": "...", "wafat": false }]
  alamat      TEXT,
  telepon     TEXT,
  catatan     TEXT,
  lat         DOUBLE PRECISION,                    -- lokasi rumah/keluarga untuk peta sebaran
  lng         DOUBLE PRECISION,
  wilayah     TEXT,                                -- kabupaten/kota (untuk statistik peta)
  lokasi_perkiraan BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE = titik perkiraan dari nama desa/kota
  diubah      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS anggota_parent_idx ON anggota(parent_id);

CREATE TABLE IF NOT EXISTS usulan (
  id          SERIAL PRIMARY KEY,
  anggota_id  INTEGER REFERENCES anggota(id) ON DELETE SET NULL,
  jenis       TEXT NOT NULL DEFAULT 'koreksi',     -- koreksi | tambah | lokasi | foto | lainnya
  pengirim    TEXT NOT NULL,
  kontak      TEXT,
  isi         TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'baru',        -- baru | disetujui | ditolak | selesai (pesan)
  lat         DOUBLE PRECISION,                    -- usulan lokasi (jenis 'lokasi')
  lng         DOUBLE PRECISION,
  data        JSONB,                               -- isi usulan terstruktur: {ubah, lama} | {anak} | {lat, lng} | {foto}
  diputus     TIMESTAMPTZ,                         -- waktu disetujui / ditolak
  dibuat      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Foto profil, satu per anggota. Disimpan di database (bukan di repo publik), JPEG base64 yang sudah diperkecil.
CREATE TABLE IF NOT EXISTS foto (
  anggota_id  INTEGER PRIMARY KEY REFERENCES anggota(id) ON DELETE CASCADE,
  data        TEXT NOT NULL,                       -- JPEG base64 (maks. ~900 px)
  kecil       TEXT,                                -- potongan avatar persegi 240 px (JPEG base64)
  pos         TEXT,                                -- titik wajah + zoom potongan, mis. '75% 25% 2.5'
  keterangan  TEXT,                                -- mis. 'KH. Mahfudz dan Hj. Ummahatun'
  diubah      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Konten tambahan yang bisa diubah tanpa deploy ulang: 'lokasi' (daftar tempat + tautan peta), 'pengurus'
CREATE TABLE IF NOT EXISTS info (
  kunci   TEXT PRIMARY KEY,
  nilai   JSONB NOT NULL,
  diubah  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bacaan (wirid, aurad, sholawat) yang ditulis ulang dari buku keluarga. Format isi: baris teks sederhana
--   "# Judul bagian", "## Sub judul", "> keterangan", "- butir (latin)", selain itu baris Arab; "×٣" = jumlah bacaan.
CREATE TABLE IF NOT EXISTS bacaan (
  slug    TEXT PRIMARY KEY,
  judul   TEXT NOT NULL,
  sub     TEXT,
  urut    INTEGER NOT NULL DEFAULT 0,
  isi     TEXT NOT NULL,
  diubah  TIMESTAMPTZ NOT NULL DEFAULT now()
);

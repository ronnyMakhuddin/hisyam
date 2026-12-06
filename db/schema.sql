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
  jenis       TEXT NOT NULL DEFAULT 'koreksi',     -- koreksi | tambah | lokasi | lainnya
  pengirim    TEXT NOT NULL,
  kontak      TEXT,
  isi         TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'baru',        -- baru | disetujui | ditolak | selesai (pesan)
  lat         DOUBLE PRECISION,                    -- usulan lokasi (jenis 'lokasi')
  lng         DOUBLE PRECISION,
  data        JSONB,                               -- isi usulan terstruktur: {ubah, lama} | {anak} | {lat, lng}
  diputus     TIMESTAMPTZ,                         -- waktu disetujui / ditolak
  dibuat      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Konten tambahan yang bisa diubah tanpa deploy ulang: 'lokasi' (daftar tempat + tautan peta), 'pengurus'
CREATE TABLE IF NOT EXISTS info (
  kunci   TEXT PRIMARY KEY,
  nilai   JSONB NOT NULL,
  diubah  TIMESTAMPTZ NOT NULL DEFAULT now()
);

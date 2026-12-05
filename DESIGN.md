# Design System Blueprint — Silsilah Bani KH. Hisyam

Hasil bedah UI (skill *webappbuilder-ui-designer*) dari referensi visual: **sampul buku "Buku Silsilah Bani KH. Hisyam bin H. Basri"**
(latar ungu tua bergradasi, judul huruf tegak tebal warna emas, tulisan latin miring "Buku Silsilah", pita hijau di bagian bawah, foto masjid).

## 1. Karakter & Gaya Desain
**Heritage Modern / Clean Islamic Family Book.** Kesan resmi, hangat, dan bermartabat seperti buku keluarga, tetapi ringan dipakai di ponsel.
Target: anggota keluarga lintas usia (sesepuh sampai cucu), mayoritas membuka dari WhatsApp di HP.

## 2. Palet Warna & Token
| Token | HEX | Tailwind terdekat | Pakai untuk |
|---|---|---|---|
| plum-900 | `#2E1046` | `purple-950` | top bar, latar hero |
| plum-800 | `#3B1559` | `purple-900` | tombol utama, angka statistik |
| plum-700 | `#5B2386` | `purple-800` | tautan, fokus input, gradasi hero |
| plum-100 / 50 | `#EFE6F6` / `#F7F2FA` | `purple-100` / `purple-50` | avatar, hover baris, chip NIK |
| gold-500 | `#F2C230` | `yellow-400` | judul hero, tombol aksen, nav aktif, garis lini masa |
| gold-100 | `#FDF3D3` | `yellow-100` | sorotan node di pohon, tag generasi |
| green-600 / 500 | `#3C8D40` / `#4FA04A` | `green-600` / `green-500` | pita bawah hero, penanda bani dari Hj. Mardliyah |
| bg | `#FBF7EF` | `stone-50` (krem) | latar halaman |
| surface | `#FFFFFF` | `white` | kartu |
| border | `#E9E1D3` | `stone-200` | garis kartu & input |
| text / body / muted | `#2A1838` / `#463A55` / `#857A92` | `slate-900/700/500` bernuansa ungu | judul / isi / keterangan |
| danger | `#B42318` | `red-700` | hapus |

## 3. Tipografi
- **Great Vibes** (skrip) — hanya aksen "Silsilah"/"Buku Silsilah" (seperti sampul).
- **Oswald 500/700** (display, huruf besar) — judul hero dan angka statistik; warna emas di atas ungu.
- **Plus Jakarta Sans 400–700** — semua teks lain. Body 15px / line-height 1.55; H1 1.55rem (hero 2–2.9rem); label 0.82rem tebal.
- NIK memakai monospace kecil agar rata saat dibaca berderet.

## 4. Layout & Navigasi
- Mobile-first, satu kolom, padding 16px, kontainer maksimum 1080px.
- Ponsel: **bottom navigation 5 menu** (Beranda, Pohon, Cari, Hubungan, Tentang). Desktop ≥860px: menu pil di top bar.
- Desktop: halaman detail & hubungan menjadi 2 kolom (`grid 1.1fr / 1fr`).

## 5. Komponen
- **Hero**: gradasi radial ungu, skrip + judul Oswald emas, 2 tombol pil (emas & outline), pita hijau 8px di bawah.
- **Kartu**: `rounded-2xl` (16px), border tipis + bayangan lembut.
- **Kartu Bani**: nomor dalam kotak 42px (ungu = ibu Hj. Asiyah, hijau = ibu Hj. Mardliyah), nama, pasangan, jumlah keturunan.
- **Baris anggota**: avatar inisial bulat (biru = L, merah muda = P), nama + generasi/bani/pasangan, chip NIK di kanan.
- **Pohon**: daftar bertingkat dengan garis penghubung ungu muda, tombol buka/tutup 26px, filter chip per bani.
- **Input**: `rounded-xl`, fokus ring ungu 3px; kotak cari berbentuk pil tinggi 48px dengan ikon.
- **Modal**: bottom sheet di ponsel, dialog tengah di desktop.

## 6. Detail Visual & Interaksi
- Radius: kartu 16px, input 10px, tombol & chip pil penuh. Bayangan `0 4px 14px rgba(46,16,70,.06)`.
- Hover kartu bani naik 2px; tombol mengecil 2% saat ditekan; spinner saat memuat; toast di bawah.
- Ikon garis gaya **Lucide** (stroke 2) disematkan sebagai SVG inline.
- Tanda `*` = wafat (konsisten dengan buku).

## 7. Blueprint ringkas (untuk Webapp Builder)
```
Gaya: heritage modern, ungu tua + emas + aksen hijau, latar krem #FBF7EF.
Font: Plus Jakarta Sans (isi), Oswald uppercase emas (judul hero/angka), Great Vibes (aksen skrip).
Warna: primary #3B1559, primary-dark #2E1046, accent #F2C230, success/green #3C8D40, border #E9E1D3, muted #857A92.
Layout: mobile-first, bottom nav 5 ikon di HP, top nav pil di desktop, max-w 1080px.
Komponen: kartu rounded-2xl border+shadow-sm, tombol pil, chip filter pil, avatar inisial, chip NIK monospace,
pohon bertingkat dengan garis penghubung, modal bottom-sheet.
Ikon: Lucide. Interaksi: hover lift, active scale .98, toast, spinner.
```

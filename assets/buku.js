// Buku silsilah PDF — dibuat di peramban dari data yang sudah dimuat (jsPDF + AutoTable, dimuat saat dibutuhkan).
// buatBuku({ S, genName, fotoUrl, bani, foto, kontak, onProgress }) → menyimpan berkas PDF.

const W = 210; const H = 297; const M = 14; // A4 potret, mm
const C = {
  plum900: [46, 16, 70], plum800: [59, 21, 89], plum700: [91, 35, 134], plum100: [239, 230, 246], plum50: [247, 242, 250],
  gold: [242, 194, 48], gold100: [253, 243, 211], goldTua: [150, 112, 10], green: [60, 141, 64], cream: [251, 247, 239],
  text: [42, 24, 56], body: [70, 58, 85], muted: [133, 122, 146], border: [233, 225, 211], white: [255, 255, 255],
};
const JUDUL = 'Buku Silsilah Bani KH. Hisyam bin H. Basri';

const _muat = new Map();
function muatSkrip(src) {
  if (!_muat.has(src)) {
    _muat.set(src, new Promise((ok, gagal) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = () => { _muat.delete(src); gagal(new Error('Gagal memuat pustaka PDF. Periksa koneksi internet.')); };
      document.head.appendChild(s);
    }));
  }
  return _muat.get(src);
}
async function pustaka() {
  await muatSkrip('assets/vendor/jspdf.umd.min.js');
  await muatSkrip('assets/vendor/jspdf.plugin.autotable.min.js');
  const autoTable = window.autoTable || ((doc, o) => doc.autoTable(o));
  return { jsPDF: window.jspdf.jsPDF, autoTable };
}

// Ambil gambar sebagai data URL. bulat=true: potongan lingkaran PNG (untuk avatar di tabel).
async function gambar(url, { bulat = false, maks = 1000 } = {}) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const blob = await r.blob();
    const src = URL.createObjectURL(blob);
    const img = await new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
    URL.revokeObjectURL(src);
    const k = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k); const h = Math.round(img.naturalHeight * k);
    const cv = document.createElement('canvas');
    if (bulat) {
      const s = Math.min(w, h, maks); cv.width = s; cv.height = s;
      const x = cv.getContext('2d');
      x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); x.clip();
      x.drawImage(img, (img.naturalWidth - Math.min(img.naturalWidth, img.naturalHeight)) / 2, (img.naturalHeight - Math.min(img.naturalWidth, img.naturalHeight)) / 2,
        Math.min(img.naturalWidth, img.naturalHeight), Math.min(img.naturalWidth, img.naturalHeight), 0, 0, s, s);
      return { data: cv.toDataURL('image/png'), w: s, h: s, fmt: 'PNG' };
    }
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    const png = blob.type === 'image/png';
    if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.drawImage(img, 0, 0, w, h);
    return png ? { data: cv.toDataURL('image/png'), w, h, fmt: 'PNG' } : { data: cv.toDataURL('image/jpeg', 0.86), w, h, fmt: 'JPEG' };
  } catch { return null; }
}

// Teks untuk font standar PDF (WinAnsi): ganti karakter di luar Latin-1 yang umum.
const bersih = (s) => String(s ?? '').replace(/[\u2018\u2019\u02BC]/g, '\u2019').replace(/[^\n\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/g, '');
const pasTeks = (p) => p.pasangan.map((s) => s.nama + (s.wafat ? '*' : '')).join(', ');
const labelPas = (p) => (p.jk === 'P' ? 'Suami' : p.jk === 'L' ? 'Istri' : 'Suami/Istri');

// ---------- teks Arab: digambar di kanvas peramban (huruf Amiri, harakat tepat), lalu ditempel sebagai gambar ----------
const PXMM = 8; // resolusi gambar teks: 8 px per mm (~200 dpi)
const adaArab = (t) => /[\u0600-\u06FF]/.test(t);
const barisArab = (t) => adaArab(t) && !/[A-Za-z]{3,}/.test(t.replace(/«[^»]*»/g, ''));
const rgb = (c) => `rgb(${c.join(',')})`;
async function siapkanHuruf() {
  if (!document.fonts?.load) return;
  await Promise.all([
    document.fonts.load('400 40px Amiri', 'بِسْمِ'), document.fonts.load('700 40px Amiri', 'بِسْمِ'),
    document.fonts.load('400 40px "Plus Jakarta Sans"', 'Aa'), document.fonts.load('700 40px "Plus Jakarta Sans"', 'Aa'),
  ]).catch(() => {});
}
// Pecah teks menjadi baris-baris gambar selebar lebarMm. arab=true: susun kata dari kanan, ×N menjadi lencana.
function gambarTeks(teks, { arab = false, pt = 10, tebal = false, warna = C.text, lebarMm = 182, lh = 1.5 }) {
  const cv = document.createElement('canvas'); const x = cv.getContext('2d');
  const px = pt * 0.3528 * PXMM;
  const huruf = arab ? `${tebal ? 700 : 400} ${px}px Amiri, 'Traditional Arabic', serif` : `${tebal ? 700 : 400} ${px}px 'Plus Jakarta Sans', Amiri, sans-serif`;
  const hurufLencana = `700 ${px * 0.58}px 'Plus Jakarta Sans', sans-serif`;
  const maks = lebarMm * PXMM; const tinggi = Math.ceil(px * lh);
  const ukur = (t, f = huruf) => { x.font = f; return x.measureText(t).width; };
  const hasil = [];
  const kanvas = (w) => { const c = document.createElement('canvas'); c.width = Math.max(4, Math.ceil(w) + 6); c.height = tinggi; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c; };
  const jadi = (c, kanan) => ({ data: c.toDataURL('image/jpeg', 0.82), wMm: c.width / PXMM, hMm: c.height / PXMM, kanan });
  if (arab) {
    const token = [];
    for (const bag of teks.split(/(×\s?[٠-٩0-9]+)/)) {
      if (/^×/.test(bag)) token.push({ lencana: bag.replace(/×\s?/, '') + '×' });
      else for (const k of bag.split(/\s+/).filter(Boolean)) token.push({ kata: k });
    }
    for (const t of token) t.w = t.kata ? ukur(t.kata) : ukur(t.lencana, hurufLencana) + px * 0.9;
    const spasi = ukur(' ') * 1.25;
    const baris = []; let kini = []; let lebar = 0;
    for (const t of token) {
      const tambah = (kini.length ? spasi : 0) + t.w;
      if (kini.length && lebar + tambah > maks) { baris.push({ isi: kini, w: lebar }); kini = []; lebar = 0; }
      lebar += (kini.length ? spasi : 0) + t.w; kini.push(t);
    }
    if (kini.length) baris.push({ isi: kini, w: lebar });
    for (const b of baris) {
      const c = kanvas(b.w); const g = c.getContext('2d');
      let xx = c.width - 3; const yy = tinggi * 0.55;
      for (const t of b.isi) {
        if (t.kata) {
          g.font = huruf; g.fillStyle = rgb(warna); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle';
          g.fillText(t.kata, xx, yy);
        } else {
          const hL = px * 0.8; const x0 = xx - t.w + px * 0.1;
          g.fillStyle = rgb(C.gold100); g.beginPath(); g.roundRect ? g.roundRect(x0, yy - hL / 2, t.w - px * 0.2, hL, hL / 2) : g.rect(x0, yy - hL / 2, t.w - px * 0.2, hL); g.fill();
          g.font = hurufLencana; g.fillStyle = rgb(C.goldTua); g.direction = 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(t.lencana, x0 + (t.w - px * 0.2) / 2, yy);
        }
        xx -= t.w + spasi;
      }
      hasil.push(jadi(c, true));
    }
    return hasil;
  }
  // teks campuran (Latin + Arab): biarkan peramban mengatur arah tulisan per baris
  const kanan = /[\u0600-\u06FF]/.test((teks.match(/[A-Za-z\u0600-\u06FF]/) || [''])[0]); // arah dari huruf kuat pertama
  const rapi = teks.replace(/×\s?([٠-٩0-9]+)/g, ' $1×');
  const baris = []; let kini = '';
  for (const k of rapi.split(/\s+/).filter(Boolean)) {
    const coba = kini ? `${kini} ${k}` : k;
    if (kini && ukur(coba) > maks) { baris.push(kini); kini = k; } else kini = coba;
  }
  if (kini) baris.push(kini);
  for (const b of baris) {
    const c = kanvas(ukur(b)); const g = c.getContext('2d');
    g.font = huruf; g.fillStyle = rgb(warna); g.textBaseline = 'middle';
    g.direction = kanan ? 'rtl' : 'ltr'; g.textAlign = kanan ? 'right' : 'left';
    g.fillText(b, kanan ? c.width - 3 : 3, tinggi * 0.55);
    hasil.push(jadi(c, kanan));
  }
  return hasil;
}

export async function buatBuku({ S, genName, fotoUrl, bani = 0, foto = true, kontak = false, aurod = false, ambilBacaan = null, onProgress = () => {} }) {
  onProgress('Menyiapkan pustaka PDF…');
  const { jsPDF, autoTable } = await pustaka();
  const root = S.root;
  const semuaBani = S.kids.get(root.id);
  const daftarBani = bani ? semuaBani.filter((b) => b.id === bani) : semuaBani;
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  // ---------- gambar ----------
  onProgress('Mengambil foto…');
  const logo = await gambar('assets/logo.png', { maks: 700 });
  const fotoBesar = new Map(); const fotoKecil = new Map();
  if (foto) {
    const besar = [root, ...daftarBani].filter((p) => p.foto_v);
    const kecil = [];
    for (const b of daftarBani) { const jalan = (p) => { if (p.foto_v && p.depth > 1) kecil.push(p); S.kids.get(p.id).forEach(jalan); }; jalan(b); }
    let n = 0; const total = besar.length + kecil.length;
    await Promise.all([
      ...besar.map(async (p) => { const g = await gambar(fotoUrl(p, false), { maks: 1100 }); if (g) fotoBesar.set(p.id, g); onProgress(`Mengambil foto… ${++n}/${total}`); }),
      ...kecil.map(async (p) => { const g = await gambar(fotoUrl(p, true), { bulat: true, maks: 160 }); if (g) fotoKecil.set(p.id, g); onProgress(`Mengambil foto… ${++n}/${total}`); }),
    ]);
  }

  let daftarBacaan = [];
  if (aurod && ambilBacaan) { onProgress('Mengambil Kumpulan Aurod & Sholawat…'); daftarBacaan = await ambilBacaan(); await siapkanHuruf(); }
  const peng = S.info.pengurus; const lok = S.info.lokasi || [];
  const nToc = 1 + daftarBani.length + daftarBacaan.length + (peng || lok.length ? 1 : 0);
  const barisToc = nToc > 11 ? 8.8 : 9.5;

  onProgress('Menyusun halaman…');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: JUDUL + (bani ? ` — Bani ${bersih(daftarBani[0].nama)}` : ''), subject: 'Silsilah keluarga', author: 'Pengurus Bani KH. Hisyam', creator: 'Aplikasi Silsilah Bani KH. Hisyam' });
  const judulHal = new Map(); // nomor halaman → judul berjalan di kaki halaman
  const fill = (c) => doc.setFillColor(...c);
  const warna = (c) => doc.setTextColor(...c);
  const font = (gaya = 'normal', ukuran = 10, nama = 'helvetica') => { doc.setFont(nama, gaya); doc.setFontSize(ukuran); };
  const tulis = (t, x, y, o = {}) => doc.text(bersih(t), x, y, o);
  const paragraf = (t, x, y, w, lh = 5) => { const baris = doc.splitTextToSize(bersih(t), w); doc.text(baris, x, y); return y + baris.length * lh; };
  const pasangGambar = (g, x, y, maksW, maksH, tengah = true) => {
    const k = Math.min(maksW / g.w, maksH / g.h); const w = g.w * k; const h = g.h * k;
    const xx = tengah ? x + (maksW - w) / 2 : x;
    doc.addImage(g.data, g.fmt, xx, y, w, h, undefined, 'FAST');
    return { x: xx, w, h };
  };
  const kepala = (atas, besar, bawah) => { // pita ungu judul halaman
    fill(C.plum800); doc.rect(0, 0, W, 34, 'F'); fill(C.gold); doc.rect(0, 34, W, 1.2, 'F');
    font('bold', 8.5); warna(C.gold); tulis(atas.toUpperCase(), M, 11, { charSpace: 0.4 });
    font('bold', 19); warna(C.white); tulis(besar, M, 21);
    if (bawah) { font('normal', 9.5); warna(C.plum100); tulis(bawah, M, 28.5); }
  };

  // ---------- 1. sampul ----------
  fill(C.plum900); doc.rect(0, 0, W, H, 'F');
  fill(C.plum800); doc.circle(W / 2, 96, 120, 'F');
  doc.setDrawColor(...C.gold); doc.setLineWidth(0.6); doc.rect(9, 9, W - 18, H - 18); doc.setLineWidth(0.2); doc.rect(11, 11, W - 22, H - 22);
  fill(C.cream); doc.roundedRect(W / 2 - 34, 34, 68, 70, 6, 6, 'F');
  if (logo) pasangGambar(logo, W / 2 - 30, 38, 60, 62);
  font('bolditalic', 34, 'times'); warna(C.gold); tulis('Buku Silsilah', W / 2, 132, { align: 'center' });
  font('bold', 26); warna(C.gold); tulis('BANI KH. HISYAM', W / 2, 148, { align: 'center', charSpace: 0.6 });
  font('bold', 17); tulis('BIN H. BASRI', W / 2, 158, { align: 'center', charSpace: 0.8 });
  fill(C.gold); doc.rect(W / 2 - 20, 165, 40, 0.8, 'F');
  font('normal', 11); warna(C.white); tulis('Catakgayam · Mojowarno · Jombang', W / 2, 174, { align: 'center' });
  if (bani) {
    const b = daftarBani[0];
    fill(C.gold); doc.roundedRect(W / 2 - 62, 186, 124, 22, 4, 4, 'F');
    font('bold', 9); warna(C.plum900); tulis(`BANI KE-${b.urut}`, W / 2, 194, { align: 'center', charSpace: 0.5 });
    font('bold', 14); tulis(b.nama + (b.wafat ? '*' : ''), W / 2, 202.5, { align: 'center' });
  }
  font('normal', 9.5); warna(C.plum100);
  tulis(`${S.list.length - 1} keturunan tercatat · ${semuaBani.length} bani`, W / 2, 252, { align: 'center' });
  tulis(`Data per ${tanggal}`, W / 2, 258, { align: 'center' });
  fill(C.green); doc.rect(11.1, H - 30, W - 22.2, 8, 'F');
  font('bold', 8.5); warna(C.white); tulis('MAJELIS AL-IKHLASH · DZURRIYAH KH. HISYAM BIN H. BASRI', W / 2, H - 24.8, { align: 'center', charSpace: 0.3 });

  // ---------- 2. daftar isi + cara membaca ----------
  doc.addPage(); judulHal.set(2, 'Daftar isi');
  kepala('Buku Silsilah', 'Daftar Isi', bani ? `Bani ${daftarBani[0].nama}` : 'Bani KH. Hisyam bin H. Basri');
  const yToc = 46; // diisi setelah semua halaman jadi
  const isiToc = [];
  const hidup = S.list.filter((p) => !p.wafat).length;
  const maxD = Math.max(...S.list.map((p) => p.depth));
  let y = yToc + nToc * barisToc + 4;
  const kotak = [[S.list.length - 1, 'Keturunan tercatat'], [semuaBani.length, 'Putra-putri (Bani)'], [maxD, 'Generasi'], [hidup, 'Masih hidup']];
  const kw = (W - 2 * M - 3 * 4) / 4;
  kotak.forEach(([n, t], i) => {
    const x = M + i * (kw + 4);
    fill(C.plum50); doc.roundedRect(x, y, kw, 22, 3, 3, 'F');
    font('bold', 18); warna(C.plum800); tulis(String(n), x + kw / 2, y + 11, { align: 'center' });
    font('normal', 8); warna(C.muted); tulis(t, x + kw / 2, y + 17.5, { align: 'center' });
  });
  y += 34;
  font('bold', 12); warna(C.text); tulis('Cara membaca buku ini', M, y); y += 7;
  font('normal', 9.5); warna(C.body);
  y = paragraf('Setiap anggota punya NIK (Nomor Induk Keluarga) yang menunjukkan urutan kelahiran di setiap generasi. Angka pertama adalah urutan putra-putri KH. Hisyam (bani), angka berikutnya urutan anak di generasi di bawahnya. Nama yang diberi tanda * sudah wafat. Nama diberi jarak menjorok sesuai generasinya, dan baris berlatar kuning adalah cucu KH. Hisyam beserta keluarganya.', M, y, W - 2 * M, 4.8) + 3;
  const contoh = [['1', 'Anak'], ['1.1', 'Cucu (Putu)'], ['1.1.1', 'Cicit (Buyut)'], ['1.1.1.1', 'Canggah'], ['1.1.1.1.1', 'Wareng'], ['1.1.1.1.1.1', 'Udheg-udheg']];
  contoh.forEach(([n, t], i) => {
    const x = M + (i % 3) * 62; const yy = y + Math.floor(i / 3) * 8;
    fill(C.plum100); doc.roundedRect(x, yy - 4, 24, 5.6, 1.5, 1.5, 'F');
    font('bold', 8.5, 'courier'); warna(C.plum800); tulis(n, x + 12, yy, { align: 'center' });
    font('normal', 9.5); warna(C.body); tulis(t, x + 27, yy);
  });
  y += 20;
  font('italic', 8.5); warna(C.muted);
  paragraf(`Disusun dari buku "Silsilah Bani KH. Hisyam bin H. Basri" (Reuni ke-2, 2026) dan pembaruan data keluarga di aplikasi silsilah. Data per ${tanggal}. Koreksi dan data baru dapat dikirim lewat aplikasi, lalu diverifikasi pengurus.`, M, y, W - 2 * M, 4.3);

  // ---------- 3. KH. Hisyam ----------
  doc.addPage(); judulHal.set(doc.getNumberOfPages(), 'KH. Hisyam bin H. Basri');
  isiToc.push({ t: 'KH. Hisyam bin H. Basri', s: 'Riwayat singkat dan putra-putri', hal: doc.getNumberOfPages() });
  kepala('Leluhur', root.nama, `Istri: ${pasTeks(root)}`);
  y = 44;
  const gR = fotoBesar.get(root.id);
  if (gR) {
    const p = pasangGambar(gR, M, y, W - 2 * M, 78);
    y += p.h + 2;
    if (root.foto_ket) { font('italic', 8.5); warna(C.muted); tulis(root.foto_ket, W / 2, y + 3, { align: 'center' }); y += 5; }
    y += 4;
  }
  font('normal', 9.8); warna(C.body);
  for (const t of [
    'KH. Hisyam lahir tahun 1898 di Desa Ngebrak, Gampengrejo, Kediri, anak ke-3 dari 13 bersaudara dari pasangan KH. Basri dan Hj. Kiswarin. Beliau menimba ilmu di Pondok Pesantren Al-Ihsan Jampes, Lirboyo, Termas Pacitan, dan juga mengaji kepada KH. Hasyim Asy’ari di Tebuireng.',
    'Pada tahun 1921 beliau menikah dengan Hj. Asiyah (putri KH. Imam Sholeh) dan menetap di Catakgayam, Mojowarno, Jombang. Sepeninggal Hj. Asiyah (1943), beliau menikah dengan Hj. Mardliyah. Dari musholla di Catakgayam Selatan, yang kini menjadi Masjid Al-Ikhlash, beliau mengajar kitab dan menghidupkan kegiatan tarekat Senenan dan Suwelasan yang berlanjut hingga sekarang.',
    'KH. Hisyam wafat pada Senin, 20 Desember 1976 (28 Dzulhijjah 1396 H) dan dimakamkan di makam keluarga Catakgayam.',
  ]) y = paragraf(t, M, y, W - 2 * M, 4.9) + 2.5;
  y += 3;
  font('bold', 12); warna(C.text); tulis(`Putra-putri (${semuaBani.length})`, M, y); y += 3;
  autoTable(doc, {
    startY: y, margin: { left: M, right: M, bottom: 18 }, theme: 'plain',
    head: [['No', 'Nama', labelPas({}) , 'Ibu', 'Keturunan']],
    body: semuaBani.map((b) => [b.urut, b.nama + (b.wafat ? '*' : ''), pasTeks(b), b.ibu || '', String(b.desc)].map(bersih)),
    styles: { fontSize: 9, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 }, textColor: C.body, lineColor: C.border, lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: C.plum800, textColor: C.white, fontStyle: 'bold', lineWidth: 0 },
    columnStyles: { 0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' }, 1: { fontStyle: 'bold', textColor: C.text }, 4: { cellWidth: 20, halign: 'right' } },
    didParseCell: (d) => {
      if (d.section === 'body' && d.column.index === 0) d.cell.styles.textColor = semuaBani[d.row.index].ibu === 'Hj. Mardliyah' ? C.green : C.plum700;
    },
  });

  // ---------- 4. setiap bani ----------
  for (const b of daftarBani) {
    onProgress(`Menyusun Bani ${b.nama}…`);
    doc.addPage();
    const hal = doc.getNumberOfPages();
    const anggota = []; const jalan = (p) => { anggota.push(p); S.kids.get(p.id).forEach(jalan); }; jalan(b);
    const gen = Math.max(...anggota.map((p) => p.depth)) - 1;
    isiToc.push({ t: `Bani ${b.urut}. ${b.nama}${b.wafat ? '*' : ''}`, s: `${labelPas(b)}: ${pasTeks(b) || '–'} · ${b.desc} keturunan`, hal });
    kepala(`Bani ke-${b.urut} · putra-putri dari Hj. ${String(b.ibu || '').replace(/^Hj\.\s*/, '') || '–'}`, b.nama + (b.wafat ? '*' : ''), `${labelPas(b)}: ${pasTeks(b) || '–'}`);
    y = 42;
    font('normal', 9.5); warna(C.body);
    tulis(`${b.desc} keturunan tercatat · ${S.kids.get(b.id).length} anak · ${gen} generasi di bawahnya`, M, y); y += 5;
    const g = fotoBesar.get(b.id);
    if (g) {
      const p = pasangGambar(g, M, y, W - 2 * M, 72);
      y += p.h + 1;
      if (b.foto_ket) { font('italic', 8.5); warna(C.muted); tulis(b.foto_ket, W / 2, y + 3, { align: 'center' }); y += 5; }
      y += 3;
    }
    const kol = ['NIK', 'Nama', 'Suami / Istri', 'Lahir'];
    if (kontak) kol.push('Alamat / Telepon');
    autoTable(doc, {
      startY: y, margin: { left: M, right: M, top: 16, bottom: 18 }, theme: 'plain', showHead: 'everyPage',
      head: [kol],
      body: anggota.map((p) => {
        const r = [p.nik, p.nama + (p.wafat ? '*' : ''), pasTeks(p), p.tahun_lahir || ''];
        if (kontak) r.push([p.alamat, p.telepon ? `Telp. ${p.telepon}` : ''].filter(Boolean).join('\n'));
        return r.map((v) => bersih(v));
      }),
      styles: { fontSize: 8.6, cellPadding: { top: 1.5, bottom: 1.5, left: 1.8, right: 1.8 }, textColor: C.body, lineColor: C.border, lineWidth: { bottom: 0.15 }, valign: 'middle' },
      headStyles: { fillColor: C.plum800, textColor: C.white, fontStyle: 'bold', fontSize: 8.6, lineWidth: 0 },
      columnStyles: kontak
        ? { 0: { cellWidth: 21, font: 'courier', fontStyle: 'bold', fontSize: 8 }, 1: { cellWidth: 56 }, 2: { cellWidth: 44 }, 3: { cellWidth: 11, halign: 'center' }, 4: { fontSize: 7.6 } }
        : { 0: { cellWidth: 24, font: 'courier', fontStyle: 'bold', fontSize: 8 }, 1: { cellWidth: 78 }, 3: { cellWidth: 13, halign: 'center' } },
      didParseCell: (d) => {
        if (d.section !== 'body') return;
        const p = anggota[d.row.index];
        if (p.depth <= 2) { d.cell.styles.fillColor = p.depth === 1 ? C.plum100 : C.gold100; if (d.column.index <= 1) d.cell.styles.fontStyle = 'bold'; }
        if (d.column.index === 0) d.cell.styles.textColor = C.plum700;
        if (d.column.index === 1) {
          d.cell.styles.textColor = C.text;
          d.cell.styles.cellPadding = { top: 1.5, bottom: 1.5, right: 1.8, left: 1.8 + Math.max(0, p.depth - 2) * 3.2 + (fotoKecil.has(p.id) ? 7.6 : 0) };
          if (fotoKecil.has(p.id)) d.cell.styles.minCellHeight = 7.4;
        }
        if (p.wafat && d.column.index <= 2) d.cell.styles.textColor = C.muted;
      },
      didDrawCell: (d) => {
        if (d.section !== 'body' || d.column.index !== 1) return;
        const p = anggota[d.row.index]; const f = fotoKecil.get(p.id);
        if (f) doc.addImage(f.data, 'PNG', d.cell.x + 1.8 + Math.max(0, p.depth - 2) * 3.2, d.cell.y + (d.cell.height - 5.6) / 2, 5.6, 5.6, undefined, 'FAST');
      },
      didDrawPage: () => { const n = doc.getNumberOfPages(); if (!judulHal.has(n)) judulHal.set(n, `Bani ${b.urut}. ${b.nama}`); },
    });
  }

  // ---------- 5. kumpulan aurod & sholawat (opsional) ----------
  if (daftarBacaan.length) {
    const CW = W - 2 * M; const BAWAH = H - 18; const ATAS = 20;
    for (const bc of daftarBacaan) {
      onProgress(`Menyusun ${bc.judul}…`);
      doc.addPage(); const hal = doc.getNumberOfPages(); judulHal.set(hal, bc.judul);
      isiToc.push({ t: bc.judul, s: bc.sub || 'Kumpulan Aurod & Sholawat', hal });
      kepala('Kumpulan Aurod & Sholawat', bc.judul, bc.sub || '');
      y = 44;
      const ruang = (h) => { if (y + h > BAWAH) { doc.addPage(); y = ATAS; return true; } return false; };
      const tempel = (gb, indent = 0) => {
        for (const g of gb) {
          ruang(g.hMm);
          const xx = g.kanan ? W - M - g.wMm : M + indent;
          doc.addImage(g.data, 'JPEG', xx, y, g.wMm, g.hMm, undefined, 'FAST');
          y += g.hMm;
        }
      };
      const latin = (t, { ukuran = 9.5, gaya = 'normal', warna: wr = C.body, indent = 0, lh = 4.6 } = {}) => {
        font(gaya, ukuran); warna(wr);
        for (const b of doc.splitTextToSize(bersih(t), CW - indent)) { ruang(lh); doc.text(b, M + indent, y + lh * 0.72); y += lh; }
      };
      let sebelumArab = false; let bagian = 0;
      for (const raw of String(bc.isi || '').split('\n')) {
        const l = raw.trim();
        if (!l) { sebelumArab = false; continue; }
        if (l.startsWith('# ')) {
          const t = l.slice(2);
          if (bagian++) y += 5;
          ruang(22); // judul jangan sendirian di bawah halaman
          if (adaArab(t)) tempel(gambarTeks(t, { pt: 12, tebal: true, warna: C.plum800, lebarMm: CW }));
          else latin(t, { ukuran: 12.5, gaya: 'bold', warna: C.plum800, lh: 6 });
          fill(C.gold100); doc.rect(M, y + 0.8, CW, 0.9, 'F'); y += 4;
          sebelumArab = false; continue;
        }
        if (l.startsWith('## ')) {
          const t = l.slice(3); y += 2; ruang(14);
          if (adaArab(t)) tempel(gambarTeks(t, { pt: 11, tebal: true, warna: C.green, lebarMm: CW, lh: 1.7 }));
          else latin(t, { ukuran: 10.5, gaya: 'bold', warna: C.green, lh: 5.4 });
          sebelumArab = false; continue;
        }
        if (l.startsWith('- ')) {
          const t = l.slice(2); const yb = y;
          if (adaArab(t)) tempel(gambarTeks(t, { pt: 9.5, warna: C.body, lebarMm: CW - 6, lh: 1.7 }), 5);
          else latin(t, { indent: 5 });
          font('bold', 9.5); warna(C.goldTua); if (y > yb) doc.text('•', M + 1, yb + 3.4);
          sebelumArab = false; continue;
        }
        if (l.startsWith('> ') || !barisArab(l)) {
          const t = l.startsWith('> ') ? l.slice(2) : l;
          y += 0.8;
          if (adaArab(t)) tempel(gambarTeks(t, { pt: 9, warna: C.muted, lebarMm: CW, lh: 1.8 }));
          else latin(t, { ukuran: 9, gaya: 'italic', warna: C.muted, lh: 4.4 });
          y += 1.2; sebelumArab = false; continue;
        }
        // baris Arab
        const gb = gambarTeks(l, { arab: true, pt: 15, warna: C.text, lebarMm: CW, lh: 2.25 });
        if (sebelumArab && !ruang(gb[0].hMm + 2)) { doc.setDrawColor(...C.border); doc.setLineDashPattern([0.8, 0.8], 0); doc.setLineWidth(0.25); doc.line(M, y + 0.6, W - M, y + 0.6); doc.setLineDashPattern([], 0); y += 1.5; }
        tempel(gb);
        sebelumArab = true;
      }
    }
  }

  // ---------- 6. pengurus & lokasi penting ----------
  if (peng || lok.length) {
    doc.addPage(); judulHal.set(doc.getNumberOfPages(), 'Pengurus');
    isiToc.push({ t: peng ? 'Pengurus dan lokasi penting' : 'Lokasi penting', s: peng?.judul || '', hal: doc.getNumberOfPages() });
    kepala('Lampiran', peng ? 'Pengurus' : 'Lokasi Penting', peng?.judul || '');
    y = 46;
    if (peng) {
      const kolW = (W - 2 * M - 8) / 2; let xi = 0; const ys = [y, y];
      for (const bag of peng.bagian || []) {
        const x = M + xi * (kolW + 8); let yy = ys[xi];
        font('bold', 10.5); warna(C.plum800); tulis(bag.nama, x, yy); yy += 5.5;
        font('normal', 9.2); warna(C.body);
        for (const it of bag.isi || []) yy = paragraf(`•  ${it}`, x, yy, kolW, 4.6);
        ys[xi] = yy + 5; xi = ys[0] <= ys[1] ? 0 : 1;
      }
      y = Math.max(...ys) + 4;
    }
    if (lok.length) {
      if (y > H - 60) { doc.addPage(); y = 24; }
      font('bold', 12); warna(C.text); tulis('Lokasi penting', M, y); y += 6;
      for (const l of lok) {
        if (y > H - 24) { doc.addPage(); y = 24; }
        font('normal', 9.2); warna(C.body);
        const y0 = y; y = paragraf(`•  ${l.nama}`, M, y, W - 2 * M - 28, 4.6);
        if (/^https:\/\//.test(l.url || '')) { font('bold', 8.5); warna(C.plum700); doc.textWithLink('Buka peta', W - M - 18, y0, { url: l.url }); }
        y += 1.5;
      }
    }
  }

  // ---------- daftar isi (halaman 2) + kaki halaman ----------
  doc.setPage(2);
  let yt = yToc;
  for (const e of isiToc) {
    font('bold', 10.5); warna(C.text); tulis(e.t, M, yt);
    const lebar = doc.getTextWidth(bersih(e.t));
    font('bold', 10.5); warna(C.plum800); tulis(String(e.hal), W - M, yt, { align: 'right' });
    doc.setDrawColor(...C.border); doc.setLineDashPattern([0.4, 1], 0); doc.setLineWidth(0.3);
    doc.line(M + lebar + 2, yt - 0.6, W - M - 9, yt - 0.6); doc.setLineDashPattern([], 0);
    if (e.s) { font('normal', 7.8); warna(C.muted); tulis(e.s.length > 110 ? e.s.slice(0, 107) + '…' : e.s, M, yt + 3.7); }
    doc.link(M, yt - 4.5, W - 2 * M, 9, { pageNumber: e.hal });
    yt += barisToc;
  }
  const total = doc.getNumberOfPages();
  let jalanJudul = '';
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    jalanJudul = judulHal.get(i) || jalanJudul;
    doc.setDrawColor(...C.border); doc.setLineWidth(0.3); doc.line(M, H - 12, W - M, H - 12);
    font('normal', 7.8); warna(C.muted);
    tulis(JUDUL, M, H - 7.5);
    tulis(jalanJudul, W / 2, H - 7.5, { align: 'center' });
    tulis(`${i} / ${total}`, W - M, H - 7.5, { align: 'right' });
  }

  onProgress('Menyimpan PDF…');
  const nama = `Buku-Silsilah-Bani-KH-Hisyam${bani ? '-' + bersih(daftarBani[0].nama).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') : ''}.pdf`;
  doc.save(nama);
  return { nama, halaman: total };
}

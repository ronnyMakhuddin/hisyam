// Aplikasi silsilah Bani KH. Hisyam bin H. Basri — HTML + JS murni, data dari /api/data.
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- ikon (gaya Lucide, stroke 2) ----------
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  tree: '<path d="M12 22v-8M12 14l-6-5M12 14l6-5"/><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="9" r="2"/><circle cx="19" cy="9" r="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  baca: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  cam: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  unduh: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

// ---------- state ----------
const S = {
  list: [], byId: new Map(), kids: new Map(), root: null, info: {},
  kode: localStorage.getItem('kodeKeluarga') || '',
  admin: sessionStorage.getItem('adminKey') || '',
  open: new Set(), banifilter: 0,
};
const GEN = ['Leluhur', 'Anak', 'Cucu (Putu)', 'Cicit (Buyut)', 'Canggah', 'Wareng', 'Udheg-udheg', 'Gantung Siwur'];
const genName = (d) => GEN[d] || `Generasi ke-${d}`;

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (S.kode) headers['x-kode'] = S.kode;
  if (S.admin) headers['x-admin'] = S.admin;
  const r = await fetch(path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  let j = {};
  try { j = await r.json(); } catch { j = { ok: false, pesan: 'Server tidak merespons dengan benar.' }; }
  j.status = r.status;
  return j;
}

function build(rows) {
  S.list = rows; S.byId = new Map(); S.kids = new Map();
  for (const r of rows) { r.pasangan = Array.isArray(r.pasangan) ? r.pasangan : []; S.byId.set(r.id, r); S.kids.set(r.id, []); }
  for (const r of rows) if (r.parent_id && S.kids.has(r.parent_id)) S.kids.get(r.parent_id).push(r);
  for (const k of S.kids.values()) k.sort((a, b) => a.urut - b.urut || a.id - b.id);
  S.root = rows.find((r) => !r.parent_id) || null;
  const walk = (p, depth, nik, bani) => {
    p.depth = depth; p.nik = nik; p.bani = bani; p.desc = 0;
    for (const c of S.kids.get(p.id)) {
      walk(c, depth + 1, nik ? `${nik}.${c.urut}` : String(c.urut), depth === 0 ? c : bani);
      p.desc += 1 + c.desc;
    }
  };
  if (S.root) walk(S.root, 0, '', null);
  for (const r of rows) r._key = norm(r.nama) + ' ' + r.pasangan.map((s) => norm(s.nama)).join(' ');
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`‘]/g, '')
  .replace(/\b(hj|h|kh|hm|drs|dra|dr|drg|apt|ir|prof|nyai|bu)\.?\s/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const initials = (n) => norm(n).split(' ').filter((w) => w.length > 1).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '•';
const tampil = (p) => `${esc(p.nama)}${p.wafat ? ' <span title="Wafat">*</span>' : ''}`;
const pasTeks = (p) => p.pasangan.map((s) => s.nama + (s.wafat ? '*' : '')).join(', ');
const ancestors = (p) => { const a = []; let c = p; while (c && c.parent_id) { c = S.byId.get(c.parent_id); if (c) a.unshift(c); } return a; };
const fotoUrl = (p, kecil) => `/api/foto?id=${p.id}&v=${p.foto_v}${kecil ? '&kecil=1' : ''}${S.kode ? `&k=${encodeURIComponent(S.kode)}` : ''}`;
const avatar = (p, cls = '') => (p.foto_v
  ? `<span class="avatar foto ${cls}"><img src="${fotoUrl(p, true)}" alt="" loading="lazy"></span>`
  : `<span class="avatar ${p.jk || ''} ${cls}">${esc(initials(p.nama))}</span>`);
const nikTag = (p) => (p.nik ? `<span class="nik">${esc(p.nik)}</span>` : '<span class="nik">0</span>');

function personRow(p, sub) {
  const sm = sub ?? [p.depth ? genName(p.depth) : 'Leluhur', p.bani && p.depth > 1 ? `Bani ${p.bani.nama}` : '', p.pasangan.length ? '⚭ ' + pasTeks(p) : '']
    .filter(Boolean).join(' · ');
  return `<a class="person" href="#/p/${p.id}">${avatar(p)}
    <span class="t"><b>${tampil(p)}</b><small>${esc(sm)}</small></span>${nikTag(p)}</a>`;
}

// ---------- navigasi ----------
const NAV = [['#/', 'Beranda', 'home'], ['#/pohon', 'Pohon', 'tree'], ['peta.html', 'Peta', 'map'], ['#/cari', 'Cari', 'search'], ['#/hubungan', 'Hubungan', 'link'], ['#/bacaan', 'Aurod', 'baca'], ['#/tentang', 'Tentang', 'book']];
const NAV_HP = ['#/', '#/pohon', 'peta.html', '#/bacaan', '#/cari'];
function renderNav() {
  const h = location.hash || '#/';
  const aktif = (href) => (href === '#/' ? h === '#/' || h === '' : href.startsWith('#') && h.startsWith(href));
  $('#topnav').innerHTML = NAV.map(([href, t]) => `<a href="${href}" class="${aktif(href) ? 'aktif' : ''}">${t}</a>`).join('')
    + (S.admin ? `<a href="#/admin" class="${aktif('#/admin') ? 'aktif' : ''}">Pengurus</a>` : '');
  $('#bottomnav').innerHTML = NAV.filter(([href]) => NAV_HP.includes(href)).map(([href, t, i]) => `<a href="${href}" class="${aktif(href) ? 'aktif' : ''}">${ic(i)}<span>${t}</span></a>`).join('');
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2800);
}
function modal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false; document.body.style.overflow = 'hidden';
  m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); };
  return m;
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; document.body.style.overflow = ''; }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ---------- halaman: beranda ----------
function pageHome() {
  const r = S.root;
  const hidup = S.list.filter((p) => !p.wafat).length;
  const maxD = Math.max(...S.list.map((p) => p.depth));
  const anak = S.kids.get(r.id);
  app.innerHTML = `
    <section class="hero">
      <div class="script">Buku Silsilah</div>
      <h1>Bani KH. Hisyam bin H. Basri</h1>
      <p>Dzurriyah KH. Hisyam (1898–1976), Catakgayam Mojowarno Jombang. Cari nama, telusuri pohon keluarga, dan ketahui hubungan kekerabatan antar-anggota.</p>
      <div class="cta"><a class="btn btn-gold" href="#/cari">${ic('search')} Cari anggota</a><a class="btn btn-ghost" href="#/pohon">${ic('tree')} Lihat pohon</a></div>
    </section>
    <div class="stats">
      <div class="stat"><b>${S.list.length - 1}</b><span>Keturunan tercatat</span></div>
      <div class="stat"><b>${anak.length}</b><span>Putra-putri (Bani)</span></div>
      <div class="stat"><b>${maxD}</b><span>Generasi (s.d. ${esc(genName(maxD).split(' ')[0])})</span></div>
      <div class="stat"><b>${hidup}</b><span>Masih hidup</span></div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Sembilan Bani</h2><span class="muted small">Klik untuk membuka cabang</span></div>
      <div class="bani-grid">${anak.map((a) => `
        <a class="card bani" href="#/pohon/${a.id}"><span class="no ${a.ibu === 'Hj. Mardliyah' ? 'm' : ''}">${a.urut}</span>
          <span class="t"><b>${tampil(a)}</b><small>⚭ ${esc(pasTeks(a))} · ${a.desc} keturunan</small></span></a>`).join('')}
      </div>
      <p class="muted small" style="margin-top:10px">Ungu: putra-putri dari Hj. Asiyah. Hijau: putra-putri dari Hj. Mardliyah. Tanda * berarti sudah wafat.</p>
    </section>
    <section class="section map-cta">
      <a class="card mapcard" href="peta.html"><span class="mapcard-ico">${ic('map')}</span><span><b>Peta Sebaran Bani</b><small>Lihat di mana saja keluarga besar tinggal, per bani dan per kabupaten/kota.</small></span>${ic('chev')}</a>
      <a class="card mapcard" href="#/bacaan"><span class="mapcard-ico gold">${ic('baca')}</span><span><b>Kumpulan Aurod &amp; Sholawat</b><small>Faydhur Robbi, Kumpulan Aurod Bani KH. Hisyam, dan Sholawat, ditulis ulang agar mudah dibaca di HP.</small></span>${ic('chev')}</a>
      <button class="card mapcard" data-buku><span class="mapcard-ico gold">${ic('unduh')}</span><span><b>Unduh Buku Silsilah (PDF)</b><small>Seluruh keluarga atau satu bani, lengkap dengan NIK dan foto, siap dibagikan atau dicetak.</small></span>${ic('chev')}</button>
      <a class="card mapcard" href="#/tentang"><span class="mapcard-ico">${ic('book')}</span><span><b>Tentang KH. Hisyam</b><small>Riwayat singkat, lokasi penting, dan pengurus.</small></span>${ic('chev')}</a>
      <a class="card mapcard" href="#/hubungan"><span class="mapcard-ico g">${ic('link')}</span><span><b>Cek Hubungan Kekerabatan</b><small>Pilih dua nama untuk tahu hubungan dan leluhur bersamanya.</small></span>${ic('chev')}</a>
    </section>
    <section class="section card">
      <h2>Ada data yang belum benar?</h2>
      <p class="muted" style="margin:0 0 12px">Buku ini terus disempurnakan. Kirim koreksi atau data anggota baru (kelahiran, pernikahan, alamat), nanti ditinjau pengurus.</p>
      <button class="btn btn-plum" data-usul>${ic('msg')} Kirim usulan</button>
    </section>`;
  app.querySelector('[data-usul]').onclick = () => formUsulan(null);
  app.querySelector('[data-buku]').onclick = () => formBuku(0);
}

// ---------- halaman: pohon ----------
function pageTree(focusId) {
  const anak = S.kids.get(S.root.id);
  if (focusId) {
    const f = S.byId.get(focusId);
    if (f) { for (const a of ancestors(f)) S.open.add(a.id); S.open.add(f.id); S.banifilter = f.depth >= 1 ? (f.depth === 1 ? f.id : f.bani.id) : 0; }
  } else if (!S.open.size) S.open.add(S.root.id);
  const draw = () => {
    const start = S.banifilter ? [S.byId.get(S.banifilter)] : [S.root];
    app.querySelector('.tree').innerHTML = `<ul>${start.map((p) => nodeHtml(p)).join('')}</ul>`;
    app.querySelectorAll('.chip').forEach((c) => c.classList.toggle('aktif', Number(c.dataset.b) === S.banifilter));
  };
  app.innerHTML = `
    <div class="section-head"><h1>Pohon Keluarga</h1></div>
    <div class="chips"><button class="chip" data-b="0">Semua</button>${anak.map((a) => `<button class="chip" data-b="${a.id}">${a.urut}. ${esc(a.nama)}</button>`).join('')}</div>
    <div class="row" style="margin:8px 0 12px"><button class="btn btn-ghost btn-sm" data-all="1">Buka semua</button><button class="btn btn-ghost btn-sm" data-all="0">Tutup semua</button><button class="btn btn-ghost btn-sm" data-buku>${ic('unduh')} Unduh PDF</button>
      <span class="muted small">NIK = Nomor Induk Keluarga sesuai buku</span></div>
    <div class="tree"></div>`;
  app.querySelectorAll('.chip').forEach((c) => (c.onclick = () => {
    S.banifilter = Number(c.dataset.b);
    if (S.banifilter) S.open.add(S.banifilter);
    draw();
  }));
  app.querySelectorAll('[data-all]').forEach((b) => (b.onclick = () => {
    const base = S.banifilter ? S.byId.get(S.banifilter) : S.root;
    if (b.dataset.all === '1') { const all = (p) => { S.open.add(p.id); S.kids.get(p.id).forEach(all); }; all(base); }
    else { S.open.clear(); S.open.add(base.id); }
    draw();
  }));
  app.querySelector('[data-buku]').onclick = () => formBuku(S.banifilter);
  app.querySelector('.tree').onclick = (e) => {
    const t = e.target.closest('.tog'); if (!t) return;
    const id = Number(t.dataset.id);
    S.open.has(id) ? S.open.delete(id) : S.open.add(id);
    draw();
  };
  draw();
  if (focusId) setTimeout(() => { const el = app.querySelector(`[data-node="${focusId}"]`); el?.scrollIntoView({ block: 'center' }); }, 50);
  function nodeHtml(p) {
    const k = S.kids.get(p.id); const buka = S.open.has(p.id);
    return `<li class="gen-${p.depth}"><div class="node ${p.id === focusId ? 'hl' : ''}" data-node="${p.id}">
      <button class="tog ${k.length ? '' : 'kosong'} ${buka ? 'buka' : ''}" data-id="${p.id}" aria-label="${buka ? 'Tutup' : 'Buka'} cabang">${ic('chev')}</button>
      ${nikTag(p)}${p.foto_v ? avatar(p, 'mini') : ''}<span class="nm"><a href="#/p/${p.id}">${tampil(p)}</a>${p.pasangan.length ? `<small>⚭ ${esc(pasTeks(p))}</small>` : ''}</span>
      ${k.length ? `<span class="cnt">${k.length} anak</span>` : ''}</div>
      ${buka && k.length ? `<ul>${k.map(nodeHtml).join('')}</ul>` : ''}</li>`;
  }
}

// ---------- halaman: cari ----------
function cari(q, limit = 60) {
  const n = norm(q); if (!n) return [];
  const words = n.split(' ');
  const nikQ = q.trim().replace(/\.$/, '');
  return S.list.filter((p) => (p.nik && p.nik === nikQ) || words.every((w) => p._key.includes(w)))
    .sort((a, b) => (norm(a.nama).startsWith(n) ? 0 : 1) - (norm(b.nama).startsWith(n) ? 0 : 1) || a.depth - b.depth)
    .slice(0, limit);
}
function pageSearch() {
  const q0 = sessionStorage.getItem('q') || '';
  const maxD = Math.max(...S.list.map((p) => p.depth));
  app.innerHTML = `<h1>Cari Anggota</h1>
    <div class="searchbox">${ic('search')}<input class="input" id="q" type="search" placeholder="Ketik nama anggota, pasangan, atau NIK (mis. 2.1.1)" value="${esc(q0)}" autocomplete="off"></div>
    <div class="chips" id="gen"><button class="chip aktif" data-g="0">Semua generasi</button>${Array.from({ length: maxD }, (_, i) => `<button class="chip" data-g="${i + 1}">${genName(i + 1).split(' ')[0]}</button>`).join('')}</div>
    <p class="muted small" id="info" style="margin:6px 0 10px"></p><div class="list" id="hasil"></div>`;
  let g = 0;
  const run = () => {
    const q = $('#q').value; sessionStorage.setItem('q', q);
    let rows = q.trim() ? cari(q, 400) : (g ? S.list.filter((p) => p.depth === g) : []);
    if (g) rows = rows.filter((p) => p.depth === g);
    $('#info').textContent = q.trim() || g ? `${rows.length} hasil` : 'Ketik minimal satu kata. Gelar (H., Hj., KH.) tidak perlu ditulis.';
    $('#hasil').innerHTML = rows.slice(0, 200).map((p) => personRow(p)).join('') || (q.trim() ? '<div class="empty">Tidak ditemukan. Coba ejaan lain.</div>' : '');
  };
  $('#q').oninput = run;
  $('#gen').onclick = (e) => { const c = e.target.closest('.chip'); if (!c) return; g = Number(c.dataset.g); $('#gen').querySelectorAll('.chip').forEach((x) => x.classList.toggle('aktif', x === c)); run(); };
  run(); $('#q').focus();
}

// ---------- halaman: detail ----------
function pagePerson(id) {
  const p = S.byId.get(id);
  if (!p) { app.innerHTML = '<div class="empty">Anggota tidak ditemukan.</div>'; return; }
  const anc = ancestors(p);
  const kids = S.kids.get(p.id);
  const sib = p.parent_id ? S.kids.get(p.parent_id).filter((x) => x.id !== p.id) : [];
  const tel = p.telepon ? p.telepon.split(/[,/]/).map((t) => t.trim()).filter(Boolean) : [];
  const wa = (t) => { let d = t.replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };
  app.innerHTML = `
    <div class="crumbs">${anc.map((a) => `<a href="#/p/${a.id}">${esc(a.nama)}</a><span class="sep">›</span>`).join('')}<b>${esc(p.nama)}</b></div>
    <div class="grid2">
      <div class="card">
        <div class="profile">${p.foto_v ? `<button class="avatar-btn" data-lihat aria-label="Lihat foto">${avatar(p, 'big')}</button>` : avatar(p, 'big')}
          <div><h1>${tampil(p)}</h1><div class="row">${nikTag(p)}<span class="tag">${esc(genName(p.depth))}</span>${p.wafat ? '<span class="tag w">Wafat</span>' : ''}${p.bani && p.depth > 1 ? `<span class="tag g">Bani ${esc(p.bani.nama)}</span>` : ''}</div></div></div>
        ${p.foto_v ? `<figure class="foto-profil"><button data-lihat aria-label="Perbesar foto"><img src="${fotoUrl(p)}" alt="Foto ${esc(p.nama)}"></button>${p.foto_ket ? `<figcaption>${esc(p.foto_ket)}</figcaption>` : ''}</figure>` : ''}
        <dl class="kv">
          ${p.depth ? `<dt>Orang tua</dt><dd><a href="#/p/${p.parent_id}">${esc(S.byId.get(p.parent_id).nama)}</a>${p.ibu ? ` &amp; ${esc(p.ibu)}` : (S.byId.get(p.parent_id).pasangan.length ? ` &amp; ${esc(pasTeks(S.byId.get(p.parent_id)))}` : '')}</dd>` : ''}
          <dt>Suami/Istri</dt><dd>${p.pasangan.length ? p.pasangan.map((s) => esc(s.nama) + (s.wafat ? ' *' : '')).join('<br>') : '<span class="muted">–</span>'}</dd>
          <dt>Tahun lahir</dt><dd>${p.tahun_lahir || '<span class="muted">–</span>'}</dd>
          <dt>Alamat</dt><dd>${p.alamat ? esc(p.alamat) : '<span class="muted">–</span>'}</dd>
          ${tel.length ? `<dt>Telepon</dt><dd>${tel.map((t) => `<a href="https://wa.me/${wa(t)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}</dd>` : ''}
          ${p.catatan ? `<dt>Catatan</dt><dd>${esc(p.catatan)}</dd>` : ''}
          <dt>Keturunan</dt><dd>${kids.length} anak · ${p.desc} total keturunan</dd>
        </dl>
        <div class="row" style="margin-top:16px">
          <a class="btn btn-ghost btn-sm" href="#/pohon/${p.id}">${ic('tree')} Di pohon</a>
          <a class="btn btn-ghost btn-sm" href="#/hubungan/${p.id}">${ic('link')} Cek hubungan</a>
          ${p.lat != null && !p.wafat ? `<a class="btn btn-ghost btn-sm" href="peta.html#p${p.id}">${ic('map')} Di peta</a>` : ''}
          <button class="btn btn-ghost btn-sm" data-usul>${ic('msg')} Usulkan koreksi</button>
          <button class="btn btn-ghost btn-sm" data-usulanak>${ic('plus')} Usulkan anak</button>
          <button class="btn btn-ghost btn-sm" data-usulfoto>${ic('cam')} ${p.foto_v ? 'Usulkan foto lain' : 'Usulkan foto'}</button>
        </div>
        ${S.admin ? `<div class="row" style="margin-top:10px;padding-top:12px;border-top:1px dashed var(--border)">
          <button class="btn btn-plum btn-sm" data-edit>${ic('edit')} Ubah</button>
          <button class="btn btn-gold btn-sm" data-add>${ic('plus')} Tambah anak</button>
          <button class="btn btn-ghost btn-sm" data-foto>${ic('cam')} Foto</button>
          ${p.depth && !kids.length ? `<button class="btn btn-danger btn-sm" data-del>Hapus</button>` : ''}</div>` : ''}
      </div>
      <div>
        <div class="section-head"><h2>Anak (${kids.length})</h2></div>
        <div class="list">${kids.map((c) => personRow(c)).join('') || '<div class="empty card">Belum ada data anak.</div>'}</div>
        ${sib.length ? `<div class="section-head section"><h2>Saudara (${sib.length})</h2></div><div class="list">${sib.map((c) => personRow(c)).join('')}</div>` : ''}
      </div>
    </div>`;
  app.querySelector('[data-usul]').onclick = () => formUsulan(p, 'koreksi');
  app.querySelector('[data-usulanak]').onclick = () => formUsulan(p, 'tambah');
  app.querySelector('[data-usulfoto]').onclick = () => formUsulan(p, 'foto');
  app.querySelectorAll('[data-lihat]').forEach((b) => (b.onclick = () => lihatFoto(p)));
  if (S.admin) {
    app.querySelector('[data-edit]').onclick = () => formAnggota(p, null);
    app.querySelector('[data-add]').onclick = () => formAnggota(null, p);
    app.querySelector('[data-foto]').onclick = () => formFoto(p);
    const d = app.querySelector('[data-del]');
    if (d) d.onclick = async () => {
      if (!confirm(`Hapus ${p.nama} dari silsilah?`)) return;
      const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'hapus', id: p.id }) });
      if (!r.ok) return toast(r.pesan);
      toast('Terhapus.'); await load(); location.hash = `#/p/${p.parent_id}`;
    };
  }
}

// ---------- halaman: hubungan ----------
function relasi(a, b) {
  if (a.id === b.id) return { label: 'Orang yang sama', kalimat: '', lca: a, da: 0, db: 0 };
  const chainA = [...ancestors(a), a]; const setA = new Map(chainA.map((x, i) => [x.id, i]));
  const chainB = [...ancestors(b), b];
  let lca = null;
  for (let i = chainB.length - 1; i >= 0; i--) if (setA.has(chainB[i].id)) { lca = chainB[i]; break; }
  const da = a.depth - lca.depth; const db = b.depth - lca.depth;
  const turun = ['', 'anak', 'cucu', 'cicit (buyut)', 'canggah', 'wareng', 'udheg-udheg', 'gantung siwur'];
  const naik = ['', 'orang tua', 'kakek/nenek (mbah)', 'buyut', 'canggah', 'wareng', 'udheg-udheg', 'gantung siwur'];
  const sepupu = ['', 'saudara kandung', 'sepupu (misan)', 'sepupu dua kali (mindoan)', 'sepupu tiga kali (mindo telu)'];
  const saudaraAtas = ['', 'paman/bibi', 'saudara kakek/nenek', 'saudara buyut', 'saudara canggah', 'saudara wareng'];
  const keponakan = ['', 'keponakan', 'cucu keponakan', 'cicit keponakan', 'canggah keponakan', 'wareng keponakan'];
  let label; let kalimat;
  if (da === 0) { label = turun[db] || `keturunan ke-${db}`; kalimat = `${b.nama} adalah ${label} dari ${a.nama}.`; }
  else if (db === 0) { label = naik[da] || `leluhur ke-${da}`; kalimat = `${b.nama} adalah ${label} dari ${a.nama}.`; }
  else if (da === db) { label = sepupu[da] || `sepupu ${da - 1} kali`; kalimat = `${a.nama} dan ${b.nama} adalah ${label}.`; }
  else {
    const [atas, bawah, dAtas, dBawah] = da < db ? [a, b, da, db] : [b, a, db, da];
    const sel = dBawah - dAtas;
    const tingkat = dAtas > 1 ? ` (jalur ${sepupu[dAtas] || 'sepupu jauh'})` : '';
    label = `${saudaraAtas[sel] || `saudara leluhur ke-${sel}`} ↔ ${keponakan[sel] || 'keponakan jauh'}`;
    kalimat = `${atas.nama} adalah ${saudaraAtas[sel] || `saudara leluhur ke-${sel}`}${tingkat} dari ${bawah.nama}. Sebaliknya, ${bawah.nama} adalah ${keponakan[sel] || 'keponakan jauh'} dari ${atas.nama}.`;
  }
  return { label, kalimat, lca, da, db, chainA: chainA.slice(setA.get(lca.id)), chainB: chainB.slice(chainB.findIndex((x) => x.id === lca.id)) };
}
function picker(el, initial, onPick) {
  const render = (p) => {
    if (p) {
      el.innerHTML = `<div class="picked">${avatar(p)}<span style="flex:1;min-width:0"><b>${tampil(p)}</b><br><small class="muted">${nikTag(p)} ${esc(genName(p.depth))}</small></span><button class="x" aria-label="Ganti">${ic('x')}</button></div>`;
      el.querySelector('.x').onclick = () => { onPick(null); render(null); };
      return;
    }
    el.innerHTML = `<div class="pick searchbox">${ic('search')}<input class="input" placeholder="Ketik nama…" autocomplete="off"><div class="drop" hidden></div></div>`;
    const inp = el.querySelector('input'); const drop = el.querySelector('.drop');
    inp.oninput = () => {
      const rows = cari(inp.value, 12);
      drop.hidden = !rows.length;
      drop.innerHTML = rows.map((r) => `<button data-id="${r.id}"><b>${tampil(r)}</b><small>${esc(r.nik || '0')} · ${esc(genName(r.depth))}${r.pasangan.length ? ' · ⚭ ' + esc(pasTeks(r)) : ''}</small></button>`).join('');
    };
    drop.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const p2 = S.byId.get(Number(b.dataset.id)); onPick(p2); render(p2); };
  };
  render(initial);
}
function pageRelation(id) {
  let A = id ? S.byId.get(id) : null; let B = null;
  app.innerHTML = `<h1>Cek Hubungan Kekerabatan</h1><p class="muted" style="margin-top:-4px">Pilih dua anggota untuk melihat hubungan dan leluhur bersama mereka.</p>
    <div class="grid2"><div class="card"><label class="f"><span>Anggota pertama</span><div id="pa"></div></label><label class="f" style="margin:0"><span>Anggota kedua</span><div id="pb"></div></label></div>
    <div class="card" id="hasil"><div class="empty">Hasil akan muncul di sini.</div></div></div>`;
  const show = () => {
    const h = $('#hasil');
    if (!A || !B) { h.innerHTML = '<div class="empty">Hasil akan muncul di sini.</div>'; return; }
    const r = relasi(A, B);
    const chain = (c) => c.map((x, i) => `<div class="person" style="padding:8px 12px;margin-left:${i * 10}px"><span class="nik">${esc(x.nik || '0')}</span><span class="t"><b>${tampil(x)}</b></span></div>`).join('');
    h.innerHTML = `<div class="rel-result"><span class="muted small">Hubungan</span><div class="big">${esc(r.label)}</div><p style="margin:0 0 8px;color:var(--text)">${esc(r.kalimat)}</p>
      ${A.id !== B.id ? `<p class="muted">Leluhur bersama terdekat: <a href="#/p/${r.lca.id}"><b>${esc(r.lca.nama)}</b></a>. ${esc(A.nama)} keturunan ke-${r.da}, ${esc(B.nama)} keturunan ke-${r.db} darinya.</p>` : ''}</div>
      ${A.id !== B.id ? `<div class="grid2"><div><b class="small muted">Jalur ${esc(A.nama)}</b><div class="path">${chain(r.chainA)}</div></div><div><b class="small muted">Jalur ${esc(B.nama)}</b><div class="path">${chain(r.chainB)}</div></div></div>` : ''}`;
  };
  picker($('#pa'), A, (p) => { A = p; show(); });
  picker($('#pb'), B, (p) => { B = p; show(); });
  show();
}

// ---------- halaman: bacaan (aurod & sholawat) ----------
const BACA = { list: null, isi: new Map(), ukuran: Number(localStorage.getItem('ukuranArab')) || 1 };
const angkaAr = /×\s?([٠-٩0-9]+)/g;
function arabHtml(t) {
  return esc(t).replace(angkaAr, (_, n) => `<span class="kali">${n}×</span>`);
}
// Ubah teks bacaan (format baris sederhana) menjadi HTML + daftar isi.
function renderBacaan(isi) {
  const toc = []; let html = ''; let li = [];
  const tutupLi = () => { if (li.length) { html += `<ul class="baca-li">${li.join('')}</ul>`; li = []; } };
  const arab = (t) => /[\u0600-\u06FF]/.test(t) && !/[A-Za-z]{3,}/.test(t.replace(/«[^»]*»/g, ''));
  for (const raw of isi.split('\n')) {
    const l = raw.trim();
    if (!l) { tutupLi(); continue; }
    if (l.startsWith('- ')) { li.push(`<li>${arabHtml(l.slice(2))}</li>`); continue; }
    tutupLi();
    if (l.startsWith('## ')) { html += `<h3 class="baca-h3" dir="auto">${esc(l.slice(3))}</h3>`; continue; }
    if (l.startsWith('# ')) {
      const id = `b${toc.length + 1}`; toc.push({ id, t: l.slice(2) });
      html += `${toc.length > 1 ? '</section>' : ''}<section class="baca-bag card" id="${id}"><h2 dir="auto">${esc(l.slice(2))}</h2>`; continue;
    }
    if (l.startsWith('> ')) { html += `<p class="baca-ket" dir="auto">${arabHtml(l.slice(2))}</p>`; continue; }
    html += arab(l) ? `<p class="ar" dir="rtl" lang="ar">${arabHtml(l)}</p>` : `<p class="baca-ket" dir="auto">${arabHtml(l)}</p>`;
  }
  tutupLi();
  if (toc.length) html += '</section>';
  return { html, toc };
}
async function pageBacaanList() {
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  if (!BACA.list) { const r = await api('/api/bacaan'); if (!r.ok) { app.innerHTML = `<div class="empty">${esc(r.pesan || 'Gagal memuat.')}</div>`; return; } BACA.list = r.bacaan; }
  app.innerHTML = `<div class="section-head"><h1>Kumpulan Aurod &amp; Sholawat</h1></div>
    <p class="muted" style="margin-top:-6px">Bacaan amalan keluarga besar Bani KH. Hisyam, ditulis ulang dari buku aslinya.</p>
    <div class="list">${BACA.list.map((b) => `<a class="card mapcard" href="#/bacaan/${esc(b.slug)}"><span class="mapcard-ico gold">${ic('baca')}</span><span><b>${esc(b.judul)}</b><small>${esc(b.sub || '')}</small></span>${ic('chev')}</a>`).join('') || '<div class="empty card">Belum ada bacaan.</div>'}</div>
    <p class="small muted" style="margin-top:14px">Teks ditulis ulang dari berkas PDF. Bila menemukan salah ketik atau harakat, sampaikan ke pengurus.</p>`;
}
async function pageBaca(slug) {
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  let b = BACA.isi.get(slug);
  if (!b) { const r = await api(`/api/bacaan?slug=${encodeURIComponent(slug)}`); if (!r.ok) { app.innerHTML = `<div class="empty">${esc(r.pesan || 'Gagal memuat.')}</div>`; return; } b = r.bacaan; BACA.isi.set(slug, b); }
  const { html, toc } = renderBacaan(b.isi);
  app.innerHTML = `<div class="crumbs"><a href="#/bacaan">Aurod &amp; Sholawat</a><span class="sep">›</span><b>${esc(b.judul)}</b></div>
    <div class="baca-top"><div><h1 style="margin:0">${esc(b.judul)}</h1>${b.sub ? `<p class="muted small" style="margin:2px 0 0">${esc(b.sub)}</p>` : ''}</div>
      <div class="baca-ukuran" role="group" aria-label="Ukuran huruf Arab"><button data-uk="-1" aria-label="Perkecil">A−</button><button data-uk="1" aria-label="Perbesar">A+</button></div></div>
    ${toc.length > 2 ? `<details class="card baca-toc"><summary>Daftar isi (${toc.length} bagian)</summary><ol>${toc.map((x) => `<li><a href="#${x.id}" data-ke="${x.id}" dir="auto">${esc(x.t)}</a></li>`).join('')}</ol></details>` : ''}
    ${S.admin ? `<div class="row" style="margin:0 0 12px"><button class="btn btn-plum btn-sm" data-ubahbaca>${ic('edit')} Ubah teks</button></div>` : ''}
    <div class="baca" style="--uk:${BACA.ukuran}">${html}</div>`;
  app.querySelectorAll('[data-uk]').forEach((x) => (x.onclick = () => {
    BACA.ukuran = Math.min(1.8, Math.max(0.8, Math.round((BACA.ukuran + Number(x.dataset.uk) * 0.1) * 10) / 10));
    localStorage.setItem('ukuranArab', BACA.ukuran); app.querySelector('.baca').style.setProperty('--uk', BACA.ukuran);
  }));
  app.querySelectorAll('[data-ke]').forEach((x) => (x.onclick = (e) => { e.preventDefault(); document.getElementById(x.dataset.ke)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  const ub = app.querySelector('[data-ubahbaca]');
  if (ub) ub.onclick = () => formBacaan(b);
}
function formBacaan(b) {
  const m = modal(`<div class="sheet-head"><h2>Ubah ${esc(b.judul)}</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <p class="small muted" style="margin-top:-4px">Format: <code># Judul bagian</code>, <code>## Sub judul</code>, <code>&gt; keterangan</code>, <code>- butir</code>, selain itu baris Arab. Tulis <code>×٣</code> untuk jumlah bacaan.</p>
    <form id="fb"><textarea class="input baca-edit" name="isi" dir="auto" spellcheck="false">${esc(b.isi)}</textarea>
      <button class="btn btn-plum" type="submit" style="width:100%;margin-top:10px">Simpan</button></form>`);
  $('#fb', m).onsubmit = async (e) => {
    e.preventDefault();
    const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'simpan_bacaan', slug: b.slug, isi: e.target.isi.value }) });
    if (!r.ok) return toast(r.pesan || 'Gagal menyimpan.');
    BACA.isi.delete(b.slug); closeModal(); toast('Bacaan tersimpan.'); pageBaca(b.slug);
  };
}

// ---------- unduh buku silsilah (PDF) ----------
// Semua bacaan lengkap (untuk bab aurod di buku PDF), memakai cache halaman bacaan.
async function ambilBacaan() {
  if (!BACA.list) { const r = await api('/api/bacaan'); if (!r.ok) throw new Error(r.pesan || 'Gagal memuat bacaan.'); BACA.list = r.bacaan; }
  const hasil = [];
  for (const b of BACA.list) {
    let isi = BACA.isi.get(b.slug);
    if (!isi) { const r = await api(`/api/bacaan?slug=${encodeURIComponent(b.slug)}`); if (!r.ok) throw new Error(r.pesan || 'Gagal memuat bacaan.'); isi = r.bacaan; BACA.isi.set(b.slug, isi); }
    hasil.push({ ...isi, sub: isi.sub ?? b.sub });
  }
  return hasil;
}
function formBuku(awal = 0) {
  let bani = awal;
  const anak = S.kids.get(S.root.id);
  const m = modal(`<div class="sheet-head"><h2>Unduh Buku Silsilah</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <p class="muted small" style="margin-top:-4px">Buku PDF ukuran A4 berisi sampul, daftar isi, riwayat KH. Hisyam, dan daftar lengkap setiap bani dengan NIK. Dibuat dari data terbaru di aplikasi.</p>
    <div class="f"><span style="display:block;font-size:.82rem;font-weight:700;color:var(--text);margin-bottom:4px">Isi buku</span>
      <div class="chips" id="bkBani" style="padding-top:0;flex-wrap:wrap;overflow:visible"><button type="button" class="chip" data-b="0">Seluruh keluarga</button>${anak.map((a) => `<button type="button" class="chip" data-b="${a.id}">${a.urut}. ${esc(a.nama)}</button>`).join('')}</div></div>
    <label class="check" style="margin-bottom:8px"><input type="checkbox" id="bkFoto" checked> Sertakan foto</label>
    <label class="check" style="margin-bottom:8px"><input type="checkbox" id="bkAurod"> Sertakan Kumpulan Aurod &amp; Sholawat</label>
    <label class="check" style="margin-bottom:6px"><input type="checkbox" id="bkKontak"> Sertakan alamat dan nomor telepon</label>
    <p class="small muted" style="margin:0 0 14px">Berkas PDF mudah tersebar lewat WhatsApp. Centang alamat dan telepon hanya bila buku untuk kalangan keluarga sendiri.</p>
    <button class="btn btn-plum" id="bkGo" style="width:100%">${ic('unduh')} Buat &amp; unduh PDF</button>
    <p class="small muted" id="bkInfo" style="margin:10px 0 0;text-align:center" aria-live="polite"></p>`);
  const tandai = () => m.querySelectorAll('#bkBani .chip').forEach((c) => c.classList.toggle('aktif', Number(c.dataset.b) === bani));
  $('#bkBani', m).onclick = (e) => { const c = e.target.closest('.chip'); if (c) { bani = Number(c.dataset.b); tandai(); } };
  tandai();
  $('#bkGo', m).onclick = async () => {
    const b = $('#bkGo', m); const info = $('#bkInfo', m);
    b.disabled = true;
    try {
      const { buatBuku } = await import('./buku.js');
      const r = await buatBuku({ S, genName, fotoUrl, bani, foto: $('#bkFoto', m).checked, kontak: $('#bkKontak', m).checked, aurod: $('#bkAurod', m).checked, ambilBacaan, onProgress: (t) => { info.textContent = t; } });
      info.textContent = `Selesai: ${r.nama} (${r.halaman} halaman).`;
      toast('Buku silsilah PDF sudah diunduh.');
    } catch (e) {
      console.error(e); info.textContent = e.message || 'Gagal membuat PDF.';
    } finally { b.disabled = false; }
  };
}

// ---------- halaman: tentang ----------
function pageAbout() {
  const lok = S.info.lokasi || []; const peng = S.info.pengurus;
  app.innerHTML = `<div class="logo-hero"><img src="assets/logo.png" alt="Majelis Al-Ikhlash, Dzurriyah KH. Hisyam bin H. Basri"></div>
  <h1>Tentang KH. Hisyam bin H. Basri</h1>
  <div class="grid2">
    <div class="card prose">
      <p>KH. Hisyam lahir tahun 1898 di Desa Ngebrak, Gampengrejo, Kediri, anak ke-3 dari 13 bersaudara dari pasangan KH. Basri dan Hj. Kiswarin.
      Beliau menimba ilmu di Pondok Pesantren Al-Ihsan Jampes, Lirboyo, Termas Pacitan, dan juga mengaji kepada KH. Hasyim Asy’ari di Tebuireng.</p>
      <p>Pada tahun 1921 beliau menikah dengan Hj. Asiyah (putri KH. Imam Sholeh) dan menetap di Catakgayam, Mojowarno, Jombang. Sepeninggal Hj. Asiyah (1943),
      beliau menikah dengan Hj. Mardliyah. Dari musholla di Catakgayam Selatan, yang kini menjadi Masjid Al-Ikhlash, beliau mengajar kitab dan menghidupkan kegiatan
      tarekat Senenan dan Suwelasan yang berlanjut hingga sekarang.</p>
      <p>Beliau dikenang sebagai pribadi yang sederhana, sabar, qona’ah, gemar muthola’ah, istiqomah berjamaah, dan menjaga silaturrahmi.
      KH. Hisyam wafat pada Senin, 20 Desember 1976 (28 Dzulhijjah 1396 H) dan dimakamkan di makam keluarga Catakgayam.</p>
      <h3>Lini masa</h3>
      <ul class="timeline">
        <li><b>1898</b> · Lahir di Ngebrak, Gampengrejo, Kediri</li>
        <li><b>1921</b> · Menikah dengan Hj. Asiyah, menetap di Catakgayam</li>
        <li><b>1923</b> · Mengajar di madrasah cikal bakal Darul Faizin</li>
        <li><b>1943</b> · Hj. Asiyah wafat; kemudian menikah dengan Hj. Mardliyah</li>
        <li><b>1976</b> · KH. Hisyam wafat di Surabaya</li>
        <li><b>1982</b> · Hj. Mardliyah wafat</li>
      </ul>
      <p class="muted small" style="margin-top:12px">Disarikan dari buku “Silsilah Bani KH. Hisyam bin H. Basri” (Reuni ke-2, 2026).</p>
    </div>
    <div>
      <div class="card"><h2>Cara membaca NIK</h2>
        <ul class="prose" style="margin:0;padding-left:18px"><li><span class="nik">1</span> Anak</li><li><span class="nik">1.1</span> Cucu (Putu)</li><li><span class="nik">1.1.1</span> Cicit (Buyut)</li>
        <li><span class="nik">1.1.1.1</span> Canggah</li><li><span class="nik">1.1.1.1.1</span> Wareng</li><li><span class="nik">1.1.1.1.1.1</span> Udheg-udheg</li></ul>
        <p class="muted small" style="margin:8px 0 0">Tanda * berarti sudah wafat.</p></div>
      ${lok.length ? `<div class="card section"><h2>Lokasi penting</h2><div class="list">${lok.map((l) => `<a class="person" href="${esc(l.url)}" target="_blank" rel="noopener"><span class="avatar">${ic('pin')}</span><span class="t"><b style="white-space:normal">${esc(l.nama)}</b><small>Buka di Google Maps</small></span></a>`).join('')}</div></div>` : ''}
      ${peng ? `<div class="card section"><h2>Pengurus</h2><p class="muted small" style="margin-top:-6px">${esc(peng.judul)}</p>${peng.bagian.map((b) => `<h3 style="margin-top:12px">${esc(b.nama)}</h3><ul class="prose" style="margin:0;padding-left:18px">${b.isi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>` : ''}
      <div class="row section"><a class="btn btn-ghost btn-sm" href="#/admin">${ic('lock')} Masuk pengurus</a>${S.kode ? '<button class="btn btn-ghost btn-sm" data-keluar>Lupakan kode keluarga</button>' : ''}</div>
    </div>
  </div>`;
  const k = app.querySelector('[data-keluar]');
  if (k) k.onclick = () => { localStorage.removeItem('kodeKeluarga'); S.kode = ''; location.reload(); };
}

// ---------- usulan (terstruktur: pengurus cukup memverifikasi) ----------
const LABEL = { nama: 'Nama', jk: 'Jenis kelamin', tahun_lahir: 'Tahun lahir', wafat: 'Status', pasangan: 'Suami/istri', alamat: 'Alamat', telepon: 'Telepon' };
function nilaiTeks(k, v) {
  if (k === 'wafat') return v ? 'Wafat' : 'Masih hidup';
  if (k === 'jk') return v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : '–';
  if (k === 'pasangan') return (v || []).map((s) => s.nama + (s.wafat ? ' *' : '')).join(', ') || '–';
  return v == null || v === '' ? '–' : String(v);
}
function fieldsHtml(d, pre) {
  return `<label class="f"><span>Nama lengkap</span><input class="input" name="${pre}nama" value="${esc(d.nama || '')}" ${pre === 'a_' ? 'required' : ''}></label>
    <div class="row">
      <label class="f grow"><span>Jenis kelamin</span><select class="input" name="${pre}jk"><option value="">–</option><option value="L" ${d.jk === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${d.jk === 'P' ? 'selected' : ''}>Perempuan</option></select></label>
      <label class="f grow"><span>Tahun lahir</span><input class="input" name="${pre}tahun_lahir" inputmode="numeric" value="${esc(d.tahun_lahir || '')}"></label>
    </div>
    <label class="check" style="margin-bottom:12px"><input type="checkbox" name="${pre}wafat" ${d.wafat ? 'checked' : ''}> Sudah wafat</label>
    <div class="f"><span style="display:block;font-size:.82rem;font-weight:700;color:var(--text);margin-bottom:4px">Suami / istri</span><div data-pas="${pre}"></div>
      <button type="button" class="btn btn-ghost btn-sm" data-addpas="${pre}">${ic('plus')} Tambah pasangan</button></div>
    <label class="f"><span>Alamat</span><input class="input" name="${pre}alamat" value="${esc(d.alamat || '')}" placeholder="Desa, kecamatan, kabupaten"></label>
    <label class="f"><span>Telepon / WA</span><input class="input" name="${pre}telepon" value="${esc(d.telepon || '')}" inputmode="tel"></label>`;
}
function pasEditor(root, pre, list) {
  const box = root.querySelector(`[data-pas="${pre}"]`);
  const draw = () => {
    box.innerHTML = list.map((s, i) => `<div class="pasangan-row"><input class="input" data-i="${i}" value="${esc(s.nama)}" placeholder="Nama pasangan">
      <label class="check small"><input type="checkbox" data-w="${i}" ${s.wafat ? 'checked' : ''}> wafat</label><button type="button" class="x" data-r="${i}">${ic('x')}</button></div>`).join('');
  };
  draw();
  box.oninput = (e) => { if (e.target.dataset.i) list[e.target.dataset.i].nama = e.target.value; };
  box.onchange = (e) => { if (e.target.dataset.w) list[e.target.dataset.w].wafat = e.target.checked; };
  box.onclick = (e) => { const r = e.target.closest('[data-r]'); if (r) { list.splice(Number(r.dataset.r), 1); draw(); } };
  root.querySelector(`[data-addpas="${pre}"]`).onclick = () => { list.push({ nama: '', wafat: false }); draw(); };
  return list;
}
function ambil(f, pre, pas) {
  const g = (k) => f.elements[pre + k];
  return { nama: g('nama').value, jk: g('jk').value, tahun_lahir: g('tahun_lahir').value, wafat: g('wafat').checked,
    pasangan: pas.filter((s) => s.nama.trim()), alamat: g('alamat').value, telepon: g('telepon').value };
}
function formUsulan(p, jenisAwal = 'koreksi') {
  let orang = p; let jenis = jenisAwal;
  const m = modal(`<div class="sheet-head"><h2>Kirim usulan</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <p class="muted small" style="margin-top:-4px">Isi data yang benar. Setelah diverifikasi pengurus, data di silsilah berubah otomatis.</p>
    <div class="f"><span style="display:block;font-size:.82rem;font-weight:700;color:var(--text);margin-bottom:4px">Anggota keluarga</span><div id="uOrang"></div></div>
    <div class="chips" id="uJenis" style="padding-top:0">
      <button type="button" class="chip" data-j="koreksi">Koreksi data</button><button type="button" class="chip" data-j="tambah">Tambah anak</button>
      <button type="button" class="chip" data-j="foto">Foto</button><button type="button" class="chip" data-j="lokasi">Lokasi rumah</button><button type="button" class="chip" data-j="lainnya">Pesan lain</button></div>
    <form id="fu"><div id="uIsi"></div>
      <div class="row"><label class="f grow"><span>Nama Anda (pengirim)</span><input class="input" name="pengirim" required></label><label class="f grow"><span>No. WA (opsional)</span><input class="input" name="kontak" inputmode="tel"></label></div>
      <input name="situs" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
      <button class="btn btn-plum" type="submit" style="width:100%" id="uKirim">Kirim untuk diverifikasi</button></form>`);
  let pasK = []; let pasA = []; let fp = null;
  const drawIsi = () => {
    m.querySelectorAll('#uJenis .chip').forEach((c) => c.classList.toggle('aktif', c.dataset.j === jenis));
    const isi = $('#uIsi', m); const kirim = $('#uKirim', m); kirim.hidden = false;
    if (jenis !== 'lainnya' && !orang) { isi.innerHTML = '<p class="muted small">Pilih dulu nama anggota keluarga di atas.</p>'; return; }
    if (jenis === 'koreksi') {
      isi.innerHTML = `<p class="small muted" style="margin:0 0 10px">Ubah isian yang salah atau kurang. Isian yang tidak diubah tetap seperti semula.</p>${fieldsHtml(orang, 'k_')}
        <label class="f"><span>Keterangan (opsional)</span><input class="input" name="isi" placeholder="mis. sumber info / alasan koreksi"></label>`;
      pasK = pasEditor(isi, 'k_', orang.pasangan.map((s) => ({ ...s })));
    } else if (jenis === 'tambah') {
      isi.innerHTML = `<p class="small muted" style="margin:0 0 10px">Anak baru dari <b>${esc(orang.nama)}</b>. Nomor urut (NIK) diberikan otomatis setelah anak terakhir.</p>${fieldsHtml({}, 'a_')}
        <label class="f"><span>Keterangan (opsional)</span><input class="input" name="isi"></label>`;
      pasA = pasEditor(isi, 'a_', []);
    } else if (jenis === 'foto') {
      isi.innerHTML = `<p class="small muted" style="margin:0 0 10px">Foto untuk <b>${esc(orang.nama)}</b>. Foto lama bersama pasangan juga boleh; ketuk wajahnya agar potongan bulat pas.</p><div id="uFoto"></div>
        <label class="f"><span>Keterangan (opsional)</span><input class="input" name="isi" placeholder="mis. foto tahun 1980 bersama istri"></label>`;
      fp = fotoPicker($('#uFoto', isi), null);
    } else if (jenis === 'lokasi' && orang.wafat) {
      isi.innerHTML = '<p class="small muted">Anggota yang sudah wafat tidak ditampilkan di peta sebaran.</p>';
      kirim.hidden = true;
    } else if (jenis === 'lokasi') {
      isi.innerHTML = `<div class="card" style="box-shadow:none;margin-bottom:12px"><p style="margin:0 0 10px">Lokasi rumah ditentukan langsung di peta (GPS atau geser pin), lalu dikirim untuk diverifikasi.</p>
        <a class="btn btn-gold" href="peta.html#kirim${orang.id}">${ic('map')} Buka peta untuk ${esc(orang.nama)}</a></div>`;
      kirim.hidden = true;
    } else {
      isi.innerHTML = `<label class="f"><span>Pesan</span><textarea class="input" name="isi" required placeholder="Pesan untuk pengurus"></textarea></label>`;
    }
  };
  picker($('#uOrang', m), orang, (x) => { orang = x; drawIsi(); });
  m.querySelectorAll('#uJenis .chip').forEach((c) => (c.onclick = () => { jenis = c.dataset.j; drawIsi(); }));
  drawIsi();
  $('#fu', m).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const kirim = { jenis, pengirim: f.pengirim.value, kontak: f.kontak.value, situs: f.situs.value, isi: f.isi ? f.isi.value : '', anggota_id: orang?.id };
    if (jenis === 'koreksi') kirim.ubah = ambil(f, 'k_', pasK);
    if (jenis === 'tambah') kirim.anak = ambil(f, 'a_', pasA);
    if (jenis === 'foto') { kirim.foto = await fp.get(); if (!kirim.foto.data) return toast('Pilih fotonya dulu.'); }
    const btn = $('#uKirim', m); btn.disabled = true;
    const r = await api('/api/usulan', { method: 'POST', body: JSON.stringify(kirim) });
    btn.disabled = false;
    if (!r.ok) return toast(r.pesan || 'Gagal mengirim.');
    closeModal(); toast(r.pesan);
  };
}

// ---------- admin ----------
function formAnggota(p, parent) {
  const baru = !p;
  const d = p || { nama: '', jk: '', tahun_lahir: '', wafat: false, ibu: '', pasangan: [], alamat: '', telepon: '', catatan: '', urut: (S.kids.get(parent.id).at(-1)?.urut || 0) + 1 };
  const m = modal(`<div class="sheet-head"><h2>${baru ? `Tambah anak ${esc(parent.nama)}` : 'Ubah data'}</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <form id="fa">
      <label class="f"><span>Nama lengkap</span><input class="input" name="nama" required value="${esc(d.nama)}"></label>
      <div class="row">
        <label class="f grow"><span>Jenis kelamin</span><select class="input" name="jk"><option value="">–</option><option value="L" ${d.jk === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${d.jk === 'P' ? 'selected' : ''}>Perempuan</option></select></label>
        <label class="f grow"><span>Tahun lahir</span><input class="input" name="tahun_lahir" inputmode="numeric" value="${esc(d.tahun_lahir || '')}"></label>
        <label class="f" style="width:110px"><span>Anak ke-</span><input class="input" name="urut" inputmode="numeric" value="${esc(d.urut)}"></label>
      </div>
      <label class="check" style="margin-bottom:12px"><input type="checkbox" name="wafat" ${d.wafat ? 'checked' : ''}> Sudah wafat</label>
      <label class="f"><span>Suami / istri</span><div id="pas"></div><button type="button" class="btn btn-ghost btn-sm" id="addpas">${ic('plus')} Tambah pasangan</button></label>
      <label class="f"><span>Alamat</span><input class="input" name="alamat" value="${esc(d.alamat || '')}"></label>
      <div class="row"><label class="f grow"><span>Telepon / WA</span><input class="input" name="telepon" value="${esc(d.telepon || '')}"></label>
        <label class="f grow"><span>Nama ibu (bila perlu)</span><input class="input" name="ibu" value="${esc(d.ibu || '')}"></label></div>
      <div class="f"><span style="display:block;font-size:.82rem;font-weight:700;color:var(--text);margin-bottom:4px">Lokasi di peta</span>
        <div class="row"><input class="input grow" name="lat" placeholder="Latitude (mis. -7.6290)" value="${esc(d.lat ?? '')}" inputmode="decimal">
          <input class="input grow" name="lng" placeholder="Longitude (mis. 112.2960)" value="${esc(d.lng ?? '')}" inputmode="decimal"></div>
        <div class="row" style="margin-top:8px"><input class="input grow" name="wilayah" placeholder="Kabupaten/kota (mis. Kab. Jombang)" value="${esc(d.wilayah || '')}">
          <button type="button" class="btn btn-ghost btn-sm" id="geo">${ic('pin')} Cari dari alamat</button></div>
        <small class="muted">${d.lokasi_perkiraan ? 'Titik saat ini adalah perkiraan dari nama desa/kota. ' : ''}Bisa juga salin koordinat dari Google Maps (tekan lama di peta).</small></div>
      <label class="f"><span>Catatan</span><textarea class="input" name="catatan" style="min-height:70px">${esc(d.catatan || '')}</textarea></label>
      <button class="btn btn-plum" type="submit" style="width:100%">Simpan</button>
    </form>`);
  const pas = [...d.pasangan.map((x) => ({ ...x }))];
  const drawPas = () => {
    $('#pas', m).innerHTML = pas.map((s, i) => `<div class="pasangan-row"><input class="input" data-i="${i}" value="${esc(s.nama)}" placeholder="Nama pasangan">
      <label class="check small"><input type="checkbox" data-w="${i}" ${s.wafat ? 'checked' : ''}> wafat</label><button type="button" class="x" data-r="${i}">${ic('x')}</button></div>`).join('');
  };
  drawPas();
  $('#pas', m).oninput = (e) => { if (e.target.dataset.i) pas[e.target.dataset.i].nama = e.target.value; };
  $('#pas', m).onchange = (e) => { if (e.target.dataset.w) pas[e.target.dataset.w].wafat = e.target.checked; };
  $('#pas', m).onclick = (e) => { const r = e.target.closest('[data-r]'); if (r) { pas.splice(Number(r.dataset.r), 1); drawPas(); } };
  $('#addpas', m).onclick = () => { pas.push({ nama: '', wafat: false }); drawPas(); };
  $('#geo', m).onclick = async () => {
    const f = $('#fa', m); const q = f.alamat.value.trim();
    if (!q) return toast('Isi alamat dulu.');
    toast('Mencari lokasi…');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=id&q=${encodeURIComponent(q)}`, { headers: { 'Accept-Language': 'id' } });
      const [hit] = await r.json();
      if (!hit) return toast('Alamat tidak ditemukan. Coba tulis nama desa + kecamatan + kabupaten.');
      f.lat.value = Number(hit.lat).toFixed(6); f.lng.value = Number(hit.lon).toFixed(6);
      const a = hit.address || {}; const kab = a.city || a.county || a.state_district || '';
      if (kab && !f.wilayah.value) f.wilayah.value = /kota|kabupaten/i.test(kab) ? kab.replace(/^Kabupaten/i, 'Kab.') : kab;
      toast('Lokasi ditemukan: ' + hit.display_name.split(',').slice(0, 3).join(','));
    } catch { toast('Gagal mencari lokasi.'); }
  };
  $('#fa', m).onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const anggota = { ...f, wafat: !!f.wafat, pasangan: pas.filter((s) => s.nama.trim()), id: p?.id, parent_id: parent?.id };
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'simpan', anggota }) });
    btn.disabled = false;
    if (!r.ok) return toast(r.pesan || 'Gagal menyimpan.');
    closeModal(); toast('Tersimpan.'); await load(); location.hash = `#/p/${r.id}`; route();
  };
}

// ---------- foto ----------
async function kecilkan(file, maks = 900) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const s = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
// Potongan avatar persegi dari titik wajah (x%, y%) dan zoom.
async function potong(src, pos, sisi = 240) {
  const img = new Image(); img.src = src; await img.decode();
  const [x, y, z = 1] = pos.split(' ').map(parseFloat);
  const w = img.naturalWidth; const h = img.naturalHeight;
  const s = Math.min(w, h) / Math.max(1, z);
  const sx = Math.min(Math.max(w * x / 100 - s / 2, 0), w - s); const sy = Math.min(Math.max(h * y / 100 - s / 2, 0), h - s);
  const c = document.createElement('canvas'); c.width = c.height = sisi;
  c.getContext('2d').drawImage(img, sx, sy, s, s, 0, 0, sisi, sisi);
  return c.toDataURL('image/jpeg', 0.85);
}
// Pemilih foto: ketuk wajah pada pratinjau dan atur zoom; avatar bulat menampilkan hasil potongan.
function fotoPicker(el, awal) {
  const st = { data: null, src: awal?.src || null, pos: awal?.pos || '50% 30% 1', kecil: null, ubahPos: false };
  const bagian = () => { const [x, y, z = 1] = st.pos.split(' ').map(parseFloat); return { x, y, z }; };
  const perbarui = async () => { if (!st.src) return; st.kecil = await potong(st.src, st.pos); const av = el.querySelector('.fside img'); if (av) av.src = st.kecil; };
  const draw = () => {
    const { x, y, z } = bagian();
    el.innerHTML = `${st.src ? `<div class="fpick"><div class="fprev"><img src="${st.src}" alt="Pratinjau"><span class="ftitik" style="left:${x}%;top:${y}%"></span></div>
      <div class="fside"><span class="avatar big foto"><img alt=""></span><small class="muted">Ketuk wajah pada foto, lalu atur zoom.</small>
      <input type="range" min="1" max="4" step="0.1" value="${z}" aria-label="Zoom potongan"></div></div>` : ''}
      <label class="btn btn-ghost btn-sm" style="margin-bottom:12px">${ic('cam')} ${st.src ? 'Ganti foto' : 'Pilih foto'}<input type="file" accept="image/*" hidden></label>`;
    el.querySelector('input[type=file]').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { st.data = await kecilkan(f); } catch { return toast('Foto tidak bisa dibaca. Coba foto lain (JPG/PNG).'); }
      st.src = st.data; st.pos = '50% 30% 1'; draw();
    };
    const pv = el.querySelector('.fprev');
    if (pv) pv.onclick = (e) => {
      const r = pv.querySelector('img').getBoundingClientRect();
      const px = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
      const py = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
      st.pos = `${px}% ${py}% ${bagian().z}`; st.ubahPos = true;
      const t = pv.querySelector('.ftitik'); t.style.left = px + '%'; t.style.top = py + '%'; perbarui();
    };
    const rg = el.querySelector('input[type=range]');
    if (rg) rg.oninput = () => { const { x, y } = bagian(); st.pos = `${x}% ${y}% ${Number(rg.value)}`; st.ubahPos = true; perbarui(); };
    perbarui();
  };
  draw();
  return {
    get: async () => ({ data: st.data, pos: st.pos, kecil: st.src ? await potong(st.src, st.pos) : null }),
    adaBaru: () => !!st.data, ubahPos: () => st.ubahPos,
  };
}
function lihatFoto(p) {
  modal(`<div class="sheet-head"><h2>${esc(p.nama)}</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <img class="lightbox" src="${fotoUrl(p)}" alt="Foto ${esc(p.nama)}">${p.foto_ket ? `<p class="small muted" style="text-align:center;margin:8px 0 0">${esc(p.foto_ket)}</p>` : ''}`);
}
function formFoto(p) {
  const m = modal(`<div class="sheet-head"><h2>Foto ${esc(p.nama)}</h2><button class="x" data-close aria-label="Tutup">${ic('x')}</button></div>
    <form id="ff"><div id="fFoto"></div>
      <label class="f"><span>Keterangan foto</span><input class="input" name="ket" value="${esc(p.foto_ket || '')}" placeholder="mis. KH. Mahfudz dan Hj. Ummahatun"></label>
      <div class="row"><button class="btn btn-plum grow" type="submit">Simpan</button>${p.foto_v ? '<button class="btn btn-danger" type="button" id="fHapus">Hapus foto</button>' : ''}</div></form>`);
  const fp = fotoPicker($('#fFoto', m), p.foto_v ? { src: fotoUrl(p), pos: p.foto_pos } : null);
  $('#ff', m).onsubmit = async (e) => {
    e.preventDefault();
    const v = await fp.get(); const ket = e.target.ket.value;
    if (!v.data && !p.foto_v) return toast('Pilih fotonya dulu.');
    const r = v.data
      ? await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'foto', id: p.id, foto: { ...v, keterangan: ket } }) })
      : await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'foto_atur', id: p.id, pos: v.pos, kecil: fp.ubahPos() ? v.kecil : null, keterangan: ket }) });
    if (!r.ok) return toast(r.pesan || 'Gagal menyimpan foto.');
    closeModal(); toast('Foto tersimpan.'); await load(); route();
  };
  const h = $('#fHapus', m);
  if (h) h.onclick = async () => {
    if (!confirm('Hapus foto ini?')) return;
    const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'hapus_foto', id: p.id }) });
    if (!r.ok) return toast(r.pesan); closeModal(); toast('Foto dihapus.'); await load(); route();
  };
}

function usulanCard(u) {
  const d = u.data || {}; const baru = u.status === 'baru';
  const tg = { baru: '', disetujui: 'g', selesai: 'g', ditolak: 'w' }[u.status] ?? 'w';
  const target = u.anggota_id ? S.byId.get(u.anggota_id) : null;
  const nm = target ? `<a href="#/p/${u.anggota_id}">${esc(target.nama)}</a> <span class="nik">${esc(target.nik || '0')}</span>` : esc(u.anggota_nama || '');
  let isi = '';
  if (u.jenis === 'koreksi' && d.ubah) {
    isi = `<p class="small" style="margin:0 0 6px">Koreksi data ${nm}</p><table class="diff"><tr><th></th><th>Sekarang</th><th>Usulan</th></tr>${Object.keys(d.ubah).map((k) => `<tr><td>${LABEL[k] || k}</td><td class="lama">${esc(nilaiTeks(k, d.lama?.[k]))}</td><td class="baru">${esc(nilaiTeks(k, d.ubah[k]))}</td></tr>`).join('')}</table>`;
  } else if (u.jenis === 'tambah' && d.anak) {
    const a = d.anak;
    isi = `<p class="small" style="margin:0 0 6px">Tambah anak dari ${nm}</p><table class="diff">${Object.keys(LABEL).filter((k) => k === 'wafat' ? a.wafat : a[k] != null && a[k] !== '' && !(Array.isArray(a[k]) && !a[k].length)).map((k) => `<tr><td>${LABEL[k]}</td><td class="baru" colspan="2">${esc(nilaiTeks(k, a[k]))}</td></tr>`).join('')}</table>`;
  } else if (u.jenis === 'foto' && d.foto?.data) {
    isi = `<p class="small" style="margin:0 0 6px">Foto untuk ${nm}</p><div class="foto-usul">${target?.foto_v ? `<figure><img src="${fotoUrl(target)}" alt=""><figcaption>Sekarang</figcaption></figure>` : ''}<figure><img src="data:image/jpeg;base64,${d.foto.data}" alt=""><figcaption>Usulan</figcaption></figure><span class="avatar big foto"><img src="data:image/jpeg;base64,${d.foto.kecil || d.foto.data}" alt=""></span></div>`;
  } else if (u.jenis === 'foto') {
    isi = `<p class="small" style="margin:0 0 6px">Foto untuk ${nm}</p>`;
  } else if (u.jenis === 'lokasi' && u.lat != null) {
    isi = `<p class="small" style="margin:0 0 6px">Lokasi rumah ${nm}: <a href="https://www.google.com/maps?q=${u.lat},${u.lng}" target="_blank" rel="noopener">${Number(u.lat).toFixed(5)}, ${Number(u.lng).toFixed(5)} ${ic('pin')}</a></p>`;
  }
  const pesan = u.isi && u.isi !== '-' && !(u.jenis === 'lokasi' && /^Lokasi rumah/.test(u.isi)) ? `<p style="margin:6px 0 0;white-space:pre-wrap" class="small">${u.jenis === 'lainnya' ? '' : '<b>Keterangan:</b> '}${esc(u.isi)}</p>` : '';
  const terstruktur = !!isi;
  return `<div class="card" style="padding:14px">
    <div class="row" style="justify-content:space-between"><b>${esc(u.pengirim)}${u.kontak ? ` · <a href="https://wa.me/${esc(String(u.kontak).replace(/\D/g, '').replace(/^0/, '62'))}" target="_blank" rel="noopener">${esc(u.kontak)}</a>` : ''}</b><span class="tag ${tg}">${esc(u.status)}</span></div>
    <p class="small muted" style="margin:2px 0 8px">${new Date(u.dibuat).toLocaleString('id-ID')}${u.jenis === 'lainnya' && target ? ` · tentang ${nm}` : ''}</p>
    ${isi}${pesan}
    ${baru ? `<div class="row" style="margin-top:12px">${terstruktur
      ? `<button class="btn btn-plum btn-sm" data-putus="setujui" data-id="${u.id}">✓ Setujui &amp; terapkan</button><button class="btn btn-ghost btn-sm" data-putus="tolak" data-id="${u.id}">Tolak</button>`
      : `<button class="btn btn-gold btn-sm" data-st="selesai" data-id="${u.id}">Tandai selesai</button><button class="btn btn-ghost btn-sm" data-putus="tolak" data-id="${u.id}">Tolak</button>`}</div>` : ''}
  </div>`;
}

async function pageAdmin() {
  if (!S.admin) {
    app.innerHTML = `<div class="card gate"><h1>Masuk Pengurus</h1><p class="muted">Untuk mengubah data silsilah dan meninjau usulan keluarga.</p>
      <form id="fl"><input class="input" type="password" name="pw" placeholder="Kata sandi pengurus" required autocomplete="current-password"><button class="btn btn-plum" style="width:100%;margin-top:10px">Masuk</button></form></div>`;
    $('#fl').onsubmit = async (e) => {
      e.preventDefault(); S.admin = e.target.pw.value;
      const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'cek' }) });
      if (!r.ok) { S.admin = ''; return toast(r.pesan); }
      sessionStorage.setItem('adminKey', S.admin); renderNav(); pageAdmin();
    };
    return;
  }
  app.innerHTML = '<div class="loading"><div class="spin"></div></div>';
  const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'usulan' }) });
  if (!r.ok) { if (r.status === 401) { sessionStorage.removeItem('adminKey'); S.admin = ''; return pageAdmin(); } app.innerHTML = `<div class="empty">${esc(r.pesan)}</div>`; return; }
  const baru = r.usulan.filter((u) => u.status === 'baru').length;
  app.innerHTML = `<div class="section-head"><h1>Pengurus</h1><button class="btn btn-ghost btn-sm" id="out">Keluar</button></div>
    <div class="card"><p style="margin:0">Usulan dari keluarga cukup <b>diverifikasi</b>: tekan <b>Setujui &amp; terapkan</b> dan data di silsilah berubah otomatis, atau <b>Tolak</b>. Tidak perlu mengetik ulang.</p></div>
    <div class="section-head section"><h2>Usulan keluarga ${baru ? `<span class="badge-n">${baru}</span>` : ''}</h2></div>
    <div class="chips" id="fStat" style="padding-top:0">${['baru', 'disetujui', 'ditolak', 'semua'].map((x) => `<button class="chip ${x === (S.fStat || 'baru') ? 'aktif' : ''}" data-fs="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>
    <div class="list">${r.usulan.filter((u) => (S.fStat || 'baru') === 'semua' || u.status === (S.fStat || 'baru') || ((S.fStat || 'baru') === 'disetujui' && u.status === 'selesai')).map(usulanCard).join('') || '<div class="empty card">Tidak ada usulan.</div>'}</div>`;
  $('#out').onclick = () => { sessionStorage.removeItem('adminKey'); S.admin = ''; renderNav(); pageAdmin(); };
  app.querySelectorAll('[data-fs]').forEach((b) => (b.onclick = () => { S.fStat = b.dataset.fs; pageAdmin(); }));
  app.querySelectorAll('[data-putus]').forEach((b) => (b.onclick = async () => {
    const aksi = b.dataset.putus;
    if (aksi === 'tolak' && !confirm('Tolak usulan ini?')) return;
    b.disabled = true;
    const x = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi, id: Number(b.dataset.id) }) });
    if (!x.ok) { b.disabled = false; return toast(x.pesan); }
    toast(aksi === 'setujui' ? 'Disetujui dan sudah diterapkan ke silsilah.' : 'Usulan ditolak.'); await load(); pageAdmin();
  }));
  app.querySelectorAll('[data-st]').forEach((b) => (b.onclick = async () => {
    const x = await api('/api/admin', { method: 'POST', body: JSON.stringify({ aksi: 'status_usulan', id: Number(b.dataset.id), status: b.dataset.st }) });
    if (!x.ok) return toast(x.pesan); pageAdmin();
  }));
}

// ---------- gerbang kode keluarga ----------
function gate(pesan) {
  app.innerHTML = `<div class="card gate"><img class="gate-logo" src="assets/logo.png" alt=""><div style="font-family:var(--script);font-size:2rem;color:var(--plum-800)">Silsilah</div>
    <h1>Bani KH. Hisyam bin H. Basri</h1><p class="muted">${esc(pesan || 'Data keluarga hanya untuk anggota keluarga. Masukkan kode keluarga dari pengurus.')}</p>
    <form id="fk"><input class="input" name="kode" placeholder="Kode keluarga" required autocomplete="off"><button class="btn btn-plum" style="width:100%;margin-top:10px">Masuk</button></form></div>`;
  $('#fk').onsubmit = async (e) => {
    e.preventDefault(); S.kode = e.target.kode.value.trim(); localStorage.setItem('kodeKeluarga', S.kode);
    await start();
  };
}

// ---------- router ----------
function route() {
  if (!S.root) return;
  renderNav(); closeModal(); window.scrollTo(0, 0);
  const h = (location.hash || '#/').slice(1);
  const [, a, b] = h.split('/');
  if (!a) return pageHome();
  if (a === 'pohon') return pageTree(b ? Number(b) : null);
  if (a === 'cari') return pageSearch();
  if (a === 'p') return pagePerson(Number(b));
  if (a === 'hubungan') return pageRelation(b ? Number(b) : null);
  if (a === 'tentang') return pageAbout();
  if (a === 'bacaan') return b ? pageBaca(decodeURIComponent(b)) : pageBacaanList();
  if (a === 'admin') return pageAdmin();
  pageHome();
}
async function load() {
  const r = await api('/api/data');
  if (r.status === 401 && r.perluKode) { const salah = !!S.kode; localStorage.removeItem('kodeKeluarga'); S.kode = ''; gate(salah ? 'Kode keluarga salah. Coba lagi.' : null); return false; }
  if (!r.ok) { app.innerHTML = `<div class="empty card">${esc(r.pesan || 'Gagal memuat data.')}</div>`; return false; }
  S.info = r.info || {};
  build(r.anggota);
  return true;
}
async function start() {
  if (await load()) route();
}
window.addEventListener('hashchange', route);
renderNav();
start();

// Peta sebaran Bani KH. Hisyam — Leaflet + OpenFreeMap (basemap.js), pola tampilan mengikuti aplikasi mapmu.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PUSAT = [-7.629, 112.296]; // Catakgayam Selatan, Mojowarno, Jombang
  const WARNA = ['#3B1559', '#D32F2F', '#1565C0', '#2E7D32', '#EF6C00', '#7B1FA2', '#00897B', '#9E9D24', '#6D4C41', '#E91E63'];
  const GEN = ['Leluhur', 'Anak', 'Cucu', 'Cicit', 'Canggah', 'Wareng', 'Udheg-udheg'];
  const S = { all: [], byId: new Map(), kids: new Map(), root: null, pts: [], filtered: [], f: { bani: new Set(), wilayah: new Set(), gen: new Set() },
    q: '', view: 'explore', sel: null, layer: 'default', kode: localStorage.getItem('kodeKeluarga') || '' };

  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`‘]/g, '')
    .replace(/\b(hj|h|kh|hm|drs|dra|dr|drg|apt|ir|prof)\.?\s/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const fotoUrl = (p, kecil) => `/api/foto?id=${p.id}&v=${p.foto_v}${kecil ? '&kecil=1' : ''}${S.kode ? `&k=${encodeURIComponent(S.kode)}` : ''}`;
  // Isi lingkaran avatar: foto bila ada, selain itu inisial.
  const avIsi = (p) => (p.foto_v ? `<img class="av-img" src="${fotoUrl(p, true)}" alt="" loading="lazy">` : esc(initials(p.nama)));
  const initials = (n) => norm(n).split(' ').filter((w) => w.length > 1).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '•';
  const warna = (p) => (p.depth === 0 ? '#2E1046' : WARNA[((p.depth === 1 ? p.urut : p.bani.urut) || 0) % WARNA.length]);
  const pasTeks = (p) => p.pasangan.map((s) => s.nama + (s.wafat ? '*' : '')).join(', ');
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 2800); };

  // ================= PETA =================
  const map = L.map('map', { zoomControl: false, attributionControl: true, minZoom: 4, maxZoom: 19 }).setView(PUSAT, 9);
  map.attributionControl.setPrefix(false);
  const LAYERS = { default: Basemap.create('default'), satellite: Basemap.create('satellite'), terrain: Basemap.create('terrain') };
  LAYERS.default.forEach((l) => l.addTo(map));
  function setLayer(name) {
    LAYERS[S.layer].forEach((l) => map.removeLayer(l)); S.layer = name; LAYERS[name].forEach((l) => l.addTo(map));
    $$('#layerPop [data-layer]').forEach((b) => b.classList.toggle('active', b.dataset.layer === name));
  }
  const cluster = L.markerClusterGroup({
    showCoverageOnHover: false, maxClusterRadius: 48, spiderfyOnMaxZoom: true,
    iconCreateFunction(c) {
      const n = c.getChildCount(); const s = n < 10 ? 34 : n < 50 ? 40 : 48;
      return L.divIcon({ html: `<div class="cl" style="width:${s}px;height:${s}px;font-size:${s > 40 ? 14 : 13}px">${n}</div>`, className: '', iconSize: [s, s] });
    },
  }).addTo(map);
  const markers = new Map();
  function pinIcon(p, sel) {
    if (p.depth === 0) return L.divIcon({ className: '', iconSize: [36, 48], iconAnchor: [18, 47],
      html: `<div class="pin pin-root${sel ? ' sel' : ''}"><svg viewBox="0 0 28 38"><path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 38 14 38s14-13.7 14-24.1C28 6.2 21.7 0 14 0z" fill="#2E1046"/>${p.foto_v ? '' : '<path d="M16 7a7 7 0 1 0 0 13 5.8 5.8 0 1 1 0-13z" fill="#F2C230"/>'}</svg>${p.foto_v ? `<img class="pin-foto" src="${fotoUrl(p, true)}" alt="">` : ''}</div>` });
    return L.divIcon({ className: '', iconSize: [28, 38], iconAnchor: [14, 37],
      html: `<div class="pin${sel ? ' sel' : ''}"><svg viewBox="0 0 28 38"><path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 38 14 38s14-13.7 14-24.1C28 6.2 21.7 0 14 0z" fill="${warna(p)}" stroke="rgba(0,0,0,.18)"/></svg>${p.foto_v ? `<img class="pin-foto" src="${fotoUrl(p, true)}" alt="">` : `<b>${esc(initials(p.nama))}</b>`}</div>` });
  }
  // Beberapa keluarga punya titik yang sama (perkiraan per desa): sebar sedikit agar tidak bertumpuk.
  function posisi(p) {
    const sama = S.pts.filter((x) => x.lat === p.lat && x.lng === p.lng);
    if (sama.length < 2) return [p.lat, p.lng];
    const i = sama.indexOf(p); const a = (i / sama.length) * Math.PI * 2; const r = 0.0012 + 0.0004 * Math.floor(i / 8);
    return [p.lat + Math.sin(a) * r, p.lng + Math.cos(a) * r];
  }
  function renderMarkers() {
    cluster.clearLayers(); markers.clear();
    const list = S.filtered.map((p) => {
      const m = L.marker(posisi(p), { icon: pinIcon(p, S.sel === p.id), title: p.nama, riseOnHover: true, zIndexOffset: p.depth === 0 ? 1000 : 0 });
      m.on('click', () => openDetail(p.id, false));
      markers.set(p.id, m); return m;
    });
    cluster.addLayers(list);
  }
  function highlight(id) {
    for (const [mid, m] of markers) { const p = S.byId.get(mid); if (mid === id || mid === S.prevSel) m.setIcon(pinIcon(p, mid === id)); }
    S.prevSel = id;
  }

  // ================= DATA =================
  async function load() {
    const h = { Accept: 'application/json' }; if (S.kode) h['x-kode'] = S.kode;
    const r = await fetch('/api/data', { headers: h, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && j.perluKode) return gate(!!S.kode);
    if (!j.ok) { toast(j.pesan || 'Gagal memuat data.'); return; }
    build(j.anggota);
    // Yang sudah wafat tidak ditampilkan di peta sebaran.
    S.pts = S.all.filter((p) => !p.wafat && p.lat != null && p.lng != null);
    applyFilter(); setView('explore');
    if (S.filtered.length) map.fitBounds(L.latLngBounds(S.filtered.filter((p) => p.lng > 110 && p.lng < 114).map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 10 });
    const m = location.hash.match(/^#p(\d+)/); if (m) openDetail(Number(m[1]), true);
    const k = location.hash.match(/^#kirim(\d+)/); if (k && S.byId.has(Number(k[1]))) { F.orang = S.byId.get(Number(k[1])); setView('form'); setSheet('full'); }
  }
  function build(rows) {
    S.all = rows; S.byId = new Map(); S.kids = new Map();
    for (const r of rows) { r.pasangan = Array.isArray(r.pasangan) ? r.pasangan : []; S.byId.set(r.id, r); S.kids.set(r.id, []); }
    for (const r of rows) if (r.parent_id && S.kids.has(r.parent_id)) S.kids.get(r.parent_id).push(r);
    for (const k of S.kids.values()) k.sort((a, b) => a.urut - b.urut || a.id - b.id);
    S.root = rows.find((r) => !r.parent_id);
    const walk = (p, d, nik, bani) => { p.depth = d; p.nik = nik; p.bani = bani; p.desc = 0;
      for (const c of S.kids.get(p.id)) { walk(c, d + 1, nik ? `${nik}.${c.urut}` : String(c.urut), d === 0 ? c : bani); p.desc += 1 + c.desc; } };
    walk(S.root, 0, '', null);
    for (const r of rows) r._key = norm(r.nama) + ' ' + r.pasangan.map((s) => norm(s.nama)).join(' ') + ' ' + norm(r.alamat) + ' ' + norm(r.wilayah);
  }
  const baniOf = (p) => (p.depth === 0 ? null : p.depth === 1 ? p : p.bani);
  function applyFilter() {
    const { bani, wilayah, gen } = S.f; const words = norm(S.q).split(' ').filter(Boolean);
    S.filtered = S.pts.filter((p) => (!bani.size || (baniOf(p) && bani.has(baniOf(p).id)))
      && (!wilayah.size || wilayah.has(p.wilayah || 'Lainnya')) && (!gen.size || gen.has(p.depth))
      && (!words.length || words.every((w) => p._key.includes(w))));
    renderMarkers();
    const n = bani.size + wilayah.size + gen.size;
    $('#chipReset').classList.toggle('hidden', !n);
    $$('#chips [data-filter]').forEach((c) => c.classList.toggle('active', S.f[c.dataset.filter === 'generasi' ? 'gen' : c.dataset.filter].size > 0));
    if (S.view === 'explore' || S.view === 'list' || S.view === 'stats') setView(S.view, true);
  }
  const count = (arr, fn) => { const m = new Map(); for (const x of arr) { const k = fn(x); if (k == null) continue; m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]); };

  // ================= SHEET =================
  const sheet = $('#sheet'); const body = $('#sheetBody');
  function setSheet(st) { sheet.dataset.state = st; document.body.dataset.sheet = st; }
  (function drag() {
    const h = $('#sheetHandle'); let y0 = null; let st0;
    h.addEventListener('pointerdown', (e) => { y0 = e.clientY; st0 = sheet.dataset.state; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointerup', (e) => {
      if (y0 == null) return; const dy = e.clientY - y0; y0 = null;
      const order = ['peek', 'half', 'full']; let i = order.indexOf(st0);
      if (Math.abs(dy) < 8) i = (i + 1) % 3; else if (dy < 0) i = Math.min(2, i + 1); else i = Math.max(0, i - 1);
      setSheet(order[i]);
    });
  })();
  function setView(v, keepState) {
    S.view = v; $$('#nav [data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
    if (v !== 'detail' && S.sel) { const id = S.sel; S.sel = null; highlight(null); markers.get(id); }
    body.innerHTML = v === 'list' ? viewList() : v === 'stats' ? viewStats() : v === 'form' ? viewForm() : viewExplore();
    if (!keepState && v !== 'explore') setSheet('half');
    bindView();
  }
  function viewExplore() {
    const wil = count(S.filtered, (p) => p.wilayah);
    const max = wil[0]?.[1] || 1;
    const anak = S.kids.get(S.root.id);
    return `<div class="brand-row"><div><div class="s">Peta Sebaran</div><div class="t">Bani KH. Hisyam bin H. Basri</div></div></div>
      <div class="quick">
        <button class="qcard" data-go="list"><b>${S.filtered.length}</b><small>Keluarga di peta</small></button>
        <button class="qcard" data-go="stats"><b>${wil.length}</b><small>Kabupaten/kota</small></button>
        <button class="qcard" data-go="stats"><b>${new Set(S.filtered.map((p) => baniOf(p)?.id).filter(Boolean)).size}</b><small>Bani</small></button>
      </div>
      <div class="legend">${anak.map((a) => `<span><i style="background:${warna(a)}"></i>${a.urut}. ${esc(a.nama.replace(/^(Hj?\.|KH\.)\s*/, ''))}</span>`).join('')}</div>
      <div class="stat-block"><h3>Wilayah terbanyak</h3>${wil.slice(0, 6).map(([k, n]) => bar(k, n, max, 'wilayah')).join('')}</div>
      <p class="note">Titik di peta adalah <b>perkiraan per desa/kecamatan</b> dari alamat di buku silsilah, bukan lokasi rumah persis.
        Satu titik mewakili satu keluarga (anggota yang alamatnya tercatat). Bantu perbarui lewat tombol <b>Kirim lokasi saya</b>.</p>`;
  }
  const bar = (k, n, max, kind, col) => `<button class="bar" data-${kind}="${esc(k)}"><span class="lbl">${esc(k)}</span><span class="trk"><span class="fil" style="width:${Math.max(4, (n / max) * 100)}%;${col ? `background:${col}` : ''}"></span></span><span class="num">${n}</span></button>`;
  function rowHtml(p) {
    const b = baniOf(p);
    return `<button class="row" data-id="${p.id}"><span class="av" style="background:${warna(p)}">${avIsi(p)}</span>
      <span class="row-main"><b>${esc(p.nama)}${p.wafat ? ' *' : ''}</b><span class="meta"><span>${esc(p.wilayah || '-')}</span><span>${GEN[p.depth] || ''}</span></span>
      ${b ? `<span class="tag" style="background:${warna(b)}1A;color:${warna(b)}">Bani ${esc(b.nama)}</span>` : ''}</span>
      <span class="nik">${esc(p.nik || '0')}</span></button>`;
  }
  function viewList() {
    const rows = [...S.filtered].sort((a, b) => (a.wilayah || '').localeCompare(b.wilayah || '') || a.depth - b.depth);
    return `<div class="sec-head"><h2>Keluarga</h2><p>${rows.length} keluarga${S.q ? ` cocok dengan “${esc(S.q)}”` : ''}</p></div>
      <div class="list">${rows.map(rowHtml).join('') || '<div class="empty">Tidak ada keluarga yang cocok dengan filter.</div>'}</div>`;
  }
  function viewStats() {
    const wil = count(S.filtered, (p) => p.wilayah); const bn = count(S.filtered, (p) => baniOf(p)?.id); const gn = count(S.filtered, (p) => p.depth).sort((a, b) => a[0] - b[0]);
    const mx = (a) => a[0]?.[1] || 1;
    return `<div class="sec-head"><h2>Statistik sebaran</h2><p>${S.filtered.length} keluarga di ${wil.length} kabupaten/kota</p></div>
      <div class="stat-block"><h3>Per kabupaten/kota</h3>${wil.map(([k, n]) => bar(k, n, mx(wil), 'wilayah')).join('')}</div>
      <div class="stat-block"><h3>Per bani</h3>${bn.map(([id, n]) => { const b = S.byId.get(id); return bar(`${b.urut}. ${b.nama}`, n, mx(bn), 'bani', warna(b)).replace(`data-bani="${esc(`${b.urut}. ${b.nama}`)}"`, `data-bani="${id}"`); }).join('')}</div>
      <div class="stat-block"><h3>Per generasi</h3>${gn.map(([g, n]) => bar(GEN[g] || `Gen ${g}`, n, Math.max(...gn.map((x) => x[1])), 'gen').replace(`data-gen="${esc(GEN[g] || `Gen ${g}`)}"`, `data-gen="${g}"`)).join('')}</div>`;
  }
  function openDetail(id, fly) {
    const p = S.byId.get(id); if (!p) return;
    S.sel = id; highlight(id); S.view = 'detail';
    $$('#nav [data-view]').forEach((b) => b.classList.remove('active'));
    const b = baniOf(p); const kids = S.kids.get(p.id);
    const tel = (p.telepon || '').split(/[,/]/).map((t) => t.trim()).filter(Boolean);
    const wa = tel[0] ? tel[0].replace(/\D/g, '').replace(/^0/, '62') : null;
    body.innerHTML = `<div class="detail-hero${p.foto_v ? ' ada-foto' : ''}"${p.foto_v ? ` style="background-image:url('${fotoUrl(p)}')"` : ''}><button class="icon-btn detail-close" data-close aria-label="Tutup"><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button>
        <span class="detail-av" style="background:${warna(p)}">${avIsi(p)}</span></div>
      <div class="detail-head"><h2>${esc(p.nama)}${p.wafat ? ' *' : ''}</h2><p><span class="nik">${esc(p.nik || '0')}</span> ${GEN[p.depth] || ''}${b ? ` · Bani ${esc(b.nama)}` : ''}</p></div>
      <div class="actions">
        <a class="act primary" href="./#/p/${p.id}"><span><svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z"/></svg></span>Profil</a>
        <a class="act" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener"><span><svg viewBox="0 0 24 24"><path d="M21.7 11.3 12.7 2.3a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5z"/></svg></span>Rute</a>
        ${wa ? `<a class="act wa" href="https://wa.me/${wa}" target="_blank" rel="noopener"><span><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.3z"/></svg></span>WhatsApp</a>` : ''}
        <button class="act" data-upd><span><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg></span>Perbarui</button>
      </div>
      <ul class="info">
        <li><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg><div>${esc(p.alamat || '-')}<small>${esc(p.wilayah || '')}${p.lokasi_perkiraan ? ' · titik perkiraan' : ''}</small></div></li>
        ${p.pasangan.length ? `<li><svg viewBox="0 0 24 24"><path d="M12 21.4 10.6 20C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.6 11.5z"/></svg><div>${esc(pasTeks(p))}<small>Suami/istri</small></div></li>` : ''}
        <li><svg viewBox="0 0 24 24"><path d="M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13z"/></svg><div>${kids.length} anak · ${p.desc} keturunan<small>${p.parent_id ? `Anak dari ${esc(S.byId.get(p.parent_id).nama)}` : 'Leluhur'}</small></div></li>
      </ul>
      ${kids.length ? `<div class="kids"><h3>Anak</h3>${kids.map((c) => `<a class="kid" href="./#/p/${c.id}"><span class="dot" style="background:${warna(c)}"></span>${esc(c.nama)}${c.wafat ? ' *' : ''}${c.lat != null && (c.lat !== p.lat || c.lng !== p.lng) ? ` <small style="color:var(--g-muted)">· ${esc(c.wilayah || '')}</small>` : ''}</a>`).join('')}</div>` : ''}
      ${p.lokasi_perkiraan ? '<p class="note">Lokasi ini perkiraan dari nama desa/kota di buku. Kalau Anda tahu lokasi rumahnya, tekan <b>Perbarui</b>.</p>' : ''}`;
    if (sheet.dataset.state === 'peek') setSheet('half');
    if (fly && p.lat != null) map.flyTo(posisi(p), Math.max(map.getZoom(), 13), { duration: 0.8 });
    bindView();
  }

  // ---- kirim lokasi (usulan) ----
  const F = { orang: null, lat: null, lng: null };
  function viewForm() {
    return `<div class="form"><h2>Kirim lokasi rumah</h2><p class="lead">Bantu lengkapi peta. Pilih nama anggota keluarga, tentukan lokasi rumahnya, lalu kirim. Pengurus akan meninjau sebelum lokasi diperbarui.</p>
      <div class="fgroup">Anggota keluarga</div>
      <div class="who" id="who">${F.orang ? `<b>${esc(F.orang.nama)}</b> <span class="nik">${esc(F.orang.nik)}</span><br><small style="color:var(--g-muted)">${esc(F.orang.alamat || 'Alamat belum tercatat')}</small> <button type="button" class="btn-outline" data-who-reset style="height:30px;margin-top:6px">Ganti</button>`
        : `<div class="field"><label>Ketik nama</label><input id="whoQ" autocomplete="off" placeholder="mis. Hilaluddin"></div><div id="whoList"></div>`}</div>
      <div class="fgroup">Lokasi</div>
      <div class="loc-box"><div class="loc-btns"><button type="button" class="btn-tonal" data-gps><svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.94 3A8.99 8.99 0 0 0 13 3.06V1h-2v2.06A8.99 8.99 0 0 0 3.06 11H1v2h2.06A8.99 8.99 0 0 0 11 20.94V23h2v-2.06A8.99 8.99 0 0 0 20.94 13H23v-2z"/></svg>GPS saya</button>
        <button type="button" class="btn-outline" data-pick><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/></svg>Pilih di peta</button></div>
        <div class="pick-coord" style="margin:0">${F.lat != null ? `${F.lat.toFixed(5)}, ${F.lng.toFixed(5)}` : 'Belum dipilih'}</div></div>
      <div class="fgroup">Pengirim</div>
      <div class="field"><label>Nama Anda</label><input id="fNama"></div>
      <div class="field"><label>No. WA (opsional)</label><input id="fWa" inputmode="tel"></div>
      <div class="field"><label>Catatan (opsional)</label><textarea id="fCat" placeholder="mis. alamat lengkap terbaru"></textarea></div>
      <p class="form-msg" id="fMsg"></p>
      <button class="btn-primary btn-block" data-send>Kirim ke pengurus</button></div>`;
  }
  async function kirim() {
    const nama = $('#fNama').value.trim();
    if (!F.orang) return ($('#fMsg').textContent = 'Pilih anggota keluarga dulu.');
    if (F.lat == null) return ($('#fMsg').textContent = 'Tentukan lokasi dulu (GPS atau pilih di peta).');
    if (!nama) return ($('#fMsg').textContent = 'Isi nama Anda.');
    const h = { 'Content-Type': 'application/json' }; if (S.kode) h['x-kode'] = S.kode;
    const isi = `Lokasi rumah ${F.orang.nama} (${F.orang.nik}): ${F.lat.toFixed(6)}, ${F.lng.toFixed(6)}${$('#fCat').value.trim() ? `\nCatatan: ${$('#fCat').value.trim()}` : ''}`;
    const r = await fetch('/api/usulan', { method: 'POST', headers: h, body: JSON.stringify({ jenis: 'lokasi', anggota_id: F.orang.id, lat: F.lat, lng: F.lng, pengirim: nama, kontak: $('#fWa').value, isi }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) return ($('#fMsg').textContent = j.pesan || 'Gagal mengirim.');
    F.orang = null; F.lat = F.lng = null; toast('Terkirim. Terima kasih!'); setView('explore'); setSheet('peek');
  }

  // ---- pilih di peta ----
  let pickCb = null;
  function startPick(cb) {
    pickCb = cb; $('#pick').classList.remove('hidden'); setSheet('peek'); sheet.style.visibility = 'hidden';
    if (F.lat != null) map.setView([F.lat, F.lng], 17); else if (map.getZoom() < 14) map.setZoom(15);
    const upd = () => { const c = map.getCenter(); $('#pickCoord').textContent = `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`; };
    map.on('move', upd); upd(); startPick.upd = upd;
  }
  function endPick(ok) {
    map.off('move', startPick.upd); $('#pick').classList.add('hidden'); sheet.style.visibility = '';
    if (ok && pickCb) { const c = map.getCenter(); pickCb(c.lat, c.lng); }
    setSheet('full');
  }

  // ---- dialog filter ----
  function dialog(kind) {
    const key = kind === 'generasi' ? 'gen' : kind;
    let opts;
    if (kind === 'bani') opts = S.kids.get(S.root.id).map((b) => ({ v: b.id, l: `${b.urut}. ${b.nama}`, c: S.pts.filter((p) => baniOf(p)?.id === b.id).length, col: warna(b) }));
    else if (kind === 'wilayah') opts = count(S.pts, (p) => p.wilayah || 'Lainnya').map(([k, n]) => ({ v: k, l: k, c: n }));
    else opts = count(S.pts, (p) => p.depth).sort((a, b) => a[0] - b[0]).map(([g, n]) => ({ v: g, l: GEN[g] || `Gen ${g}`, c: n }));
    const sel = new Set(S.f[key]);
    $('#dialog').innerHTML = `<div class="dlg-head"><h3>${kind === 'bani' ? 'Pilih bani' : kind === 'wilayah' ? 'Pilih wilayah' : 'Pilih generasi'}</h3><button class="icon-btn" data-x><svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div>
      <div class="dlg-body">${opts.map((o) => `<label class="opt"><input type="checkbox" value="${esc(o.v)}" ${sel.has(o.v) ? 'checked' : ''}>${o.col ? `<span class="dot" style="background:${o.col}"></span>` : ''}<span>${esc(o.l)}</span><span class="cnt">${o.c}</span></label>`).join('')}</div>
      <div class="dlg-foot"><button class="btn-outline" data-clear>Hapus</button><button class="btn-primary" data-ok>Terapkan</button></div>`;
    $('#dialog').classList.remove('hidden'); $('#scrim').classList.remove('hidden');
    const close = () => { $('#dialog').classList.add('hidden'); $('#scrim').classList.add('hidden'); };
    $('#dialog [data-x]').onclick = close; $('#scrim').onclick = close;
    $('#dialog [data-clear]').onclick = () => $$('#dialog input').forEach((i) => (i.checked = false));
    $('#dialog [data-ok]').onclick = () => {
      S.f[key] = new Set($$('#dialog input:checked').map((i) => (kind === 'wilayah' ? i.value : Number(i.value))));
      close(); applyFilter(); fitFiltered();
    };
  }
  function fitFiltered() {
    if (!S.filtered.length) return;
    map.fitBounds(L.latLngBounds(S.filtered.map((p) => [p.lat, p.lng])), { padding: [60, 60], maxZoom: 12 });
  }

  // ---- interaksi umum ----
  function bindView() {
    $$('[data-go]', body).forEach((b) => (b.onclick = () => setView(b.dataset.go)));
    $$('.row[data-id]', body).forEach((b) => (b.onclick = () => openDetail(Number(b.dataset.id), true)));
    $$('[data-wilayah]', body).forEach((b) => (b.onclick = () => { S.f.wilayah = new Set([b.dataset.wilayah]); applyFilter(); fitFiltered(); setView('list'); }));
    $$('[data-bani]', body).forEach((b) => (b.onclick = () => { S.f.bani = new Set([Number(b.dataset.bani)]); applyFilter(); fitFiltered(); setView('list'); }));
    $$('[data-gen]', body).forEach((b) => (b.onclick = () => { S.f.gen = new Set([Number(b.dataset.gen)]); applyFilter(); fitFiltered(); setView('list'); }));
    const c = $('[data-close]', body); if (c) c.onclick = () => { S.sel = null; highlight(null); setView('explore'); setSheet('peek'); };
    const u = $('[data-upd]', body); if (u) u.onclick = () => { F.orang = S.byId.get(S.sel); setView('form'); setSheet('full'); };
    const wq = $('#whoQ', body);
    if (wq) wq.oninput = () => {
      const w = norm(wq.value).split(' ').filter(Boolean);
      const rows = w.length ? S.all.filter((p) => !p.wafat && w.every((x) => p._key.includes(x))).slice(0, 8) : [];
      $('#whoList').innerHTML = rows.map((p) => `<button class="sg-item" data-who="${p.id}"><span class="sg-ico" style="background:${warna(p)};color:#fff">${avIsi(p)}</span><span><b>${esc(p.nama)}</b><small>${esc(p.nik || '0')} · ${esc(p.alamat || '')}</small></span></button>`).join('');
      $$('[data-who]').forEach((b) => (b.onclick = () => { F.orang = S.byId.get(Number(b.dataset.who)); setView('form', true); }));
    };
    const wr = $('[data-who-reset]', body); if (wr) wr.onclick = () => { F.orang = null; setView('form', true); };
    const g = $('[data-gps]', body); if (g) g.onclick = () => locate((lat, lng) => { F.lat = lat; F.lng = lng; setView('form', true); });
    const pk = $('[data-pick]', body); if (pk) pk.onclick = () => startPick((lat, lng) => { F.lat = lat; F.lng = lng; setView('form', true); });
    const sd = $('[data-send]', body); if (sd) sd.onclick = kirim;
  }
  let meMarker = null;
  function locate(cb) {
    if (!navigator.geolocation) return toast('Perangkat tidak mendukung GPS.');
    toast('Mencari lokasi Anda…');
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      if (meMarker) map.removeLayer(meMarker);
      meMarker = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18] }), interactive: false, zIndexOffset: 1500 }).addTo(map);
      map.flyTo([lat, lng], 14); cb && cb(lat, lng);
    }, () => toast('Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser.'), { enableHighAccuracy: true, timeout: 12000 });
  }

  // ---- pencarian ----
  const q = $('#q'); const sg = $('#suggest');
  q.oninput = () => {
    S.q = q.value; $('#clearQ').classList.toggle('hidden', !q.value);
    const w = norm(q.value).split(' ').filter(Boolean);
    if (!w.length) { sg.classList.add('hidden'); applyFilter(); return; }
    const wil = [...new Set(S.pts.map((p) => p.wilayah))].filter((x) => x && w.every((t) => norm(x).includes(t))).slice(0, 3);
    const ppl = S.pts.filter((p) => w.every((t) => p._key.includes(t))).slice(0, 7);
    sg.innerHTML = wil.map((x) => `<button class="sg-item" data-sw="${esc(x)}"><span class="sg-ico"><svg viewBox="0 0 24 24"><path d="M20.5 3l-.2.1L15 5.1 9 3 3.4 4.9c-.2.1-.4.3-.4.5v15.1c0 .3.2.5.5.5l.2-.1L9 18.9l6 2.1 5.6-1.9c.2-.1.4-.3.4-.5V3.5c0-.3-.2-.5-.5-.5z"/></svg></span><span><b>${esc(x)}</b><small>Wilayah · ${S.pts.filter((p) => p.wilayah === x).length} keluarga</small></span></button>`).join('')
      + ppl.map((p) => `<button class="sg-item" data-sp="${p.id}"><span class="sg-ico" style="background:${warna(p)};color:#fff;font-size:12px;font-weight:700">${avIsi(p)}</span><span><b>${esc(p.nama)}</b><small>${esc(p.wilayah || '')} · ${GEN[p.depth] || ''}</small></span></button>`).join('')
      || '<div class="empty" style="padding:16px">Tidak ditemukan di peta</div>';
    sg.classList.remove('hidden');
    $$('[data-sw]', sg).forEach((b) => (b.onclick = () => { q.value = ''; S.q = ''; sg.classList.add('hidden'); S.f.wilayah = new Set([b.dataset.sw]); applyFilter(); fitFiltered(); setView('list'); }));
    $$('[data-sp]', sg).forEach((b) => (b.onclick = () => { sg.classList.add('hidden'); q.blur(); openDetail(Number(b.dataset.sp), true); }));
    applyFilter();
  };
  q.onkeydown = (e) => { if (e.key === 'Enter') { sg.classList.add('hidden'); q.blur(); setView('list'); fitFiltered(); } };
  $('#clearQ').onclick = () => { q.value = ''; S.q = ''; $('#clearQ').classList.add('hidden'); sg.classList.add('hidden'); applyFilter(); };
  map.on('click', () => sg.classList.add('hidden'));

  // ---- tombol ----
  $$('#chips [data-filter]').forEach((c) => (c.onclick = () => dialog(c.dataset.filter)));
  $('#chipReset').onclick = () => { S.f = { bani: new Set(), wilayah: new Set(), gen: new Set() }; applyFilter(); fitFiltered(); };
  $('#btnLayers').onclick = (e) => { e.stopPropagation(); $('#layerPop').classList.toggle('hidden'); };
  $$('#layerPop [data-layer]').forEach((b) => (b.onclick = () => { setLayer(b.dataset.layer); $('#layerPop').classList.add('hidden'); }));
  document.addEventListener('click', (e) => { if (!e.target.closest('#layerPop,#btnLayers')) $('#layerPop').classList.add('hidden'); });
  $('#btnHome').onclick = () => { if (S.root) openDetail(S.root.id, false); map.flyTo(PUSAT, 14); };
  $('#btnLocate').onclick = () => locate();
  $('#btnAdd').onclick = () => { setView('form'); setSheet('full'); };
  $('#pickCancel').onclick = () => endPick(false);
  $('#pickOk').onclick = () => endPick(true);
  $$('#nav [data-view]').forEach((b) => (b.onclick = () => { setView(b.dataset.view); if (b.dataset.view === 'explore') setSheet('peek'); }));

  function gate(salah) {
    const g = document.createElement('div'); g.className = 'gate';
    g.innerHTML = `<form><img src="assets/logo.png" alt="" style="display:block;width:140px;margin:0 auto 12px;background:#FBF7EF;border-radius:18px;padding:12px"><div style="font-family:'Great Vibes',cursive;font-size:30px">Peta Sebaran</div><h2 style="font-family:Oswald,sans-serif;color:var(--gold);text-transform:uppercase;margin:4px 0 8px">Bani KH. Hisyam</h2>
      <p style="opacity:.85;margin:0">${salah ? 'Kode keluarga salah. Coba lagi.' : 'Masukkan kode keluarga dari pengurus.'}</p><input name="k" placeholder="Kode keluarga" required autocomplete="off"><button class="btn-primary">Masuk</button></form>`;
    document.body.appendChild(g);
    g.querySelector('form').onsubmit = (e) => { e.preventDefault(); S.kode = e.target.k.value.trim(); localStorage.setItem('kodeKeluarga', S.kode); g.remove(); load(); };
    localStorage.removeItem('kodeKeluarga'); S.kode = '';
  }

  setSheet('peek');
  load();
})();

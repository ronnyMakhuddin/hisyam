// Server lokal untuk mencoba tampilan tanpa Neon: node test/devserver.mjs [data.json] [foto.json] [info.json]
// foto.json: array {anggota_id,data,kecil,pos,keterangan}; info.json: array {kunci,nilai}. Jangan commit data keluarga.
// data.json opsional: array anggota {id,parent_id,urut,nama,...}. Tanpa itu dipakai data contoh kecil.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { _setDb } from '../api/_lib.js';
import data from '../api/data.js';
import admin from '../api/admin.js';
import usulan from '../api/usulan.js';
import foto from '../api/foto.js';
import bacaan from '../api/bacaan.js';

const root = new URL('..', import.meta.url).pathname;
let anggota = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : [
  { id: 1, parent_id: null, urut: 0, nama: 'KH. Contoh Leluhur', jk: 'L', tahun_lahir: 1900, wafat: true, ibu: null, pasangan: [{ nama: 'Hj. Istri', wafat: true }] },
  { id: 2, parent_id: 1, urut: 1, nama: 'Hj. Anak Pertama', jk: 'P', wafat: false, pasangan: [{ nama: 'H. Menantu', wafat: false }] },
  { id: 3, parent_id: 1, urut: 2, nama: 'H. Anak Kedua', jk: 'L', wafat: false, pasangan: [] },
  { id: 4, parent_id: 2, urut: 1, nama: 'Cucu Satu', wafat: false, pasangan: [] },
  { id: 5, parent_id: 3, urut: 1, nama: 'Cucu Dua', wafat: false, pasangan: [] },
];
const usul = [];
const BACAAN = existsSync('/home/user/bacaan') ? ['faydhur', 'aurad', 'sholawat'].map((slug, i) => ({ slug, judul: slug, sub: '', urut: i, isi: readFileSync(`/home/user/bacaan/${slug}.txt`, 'utf8') })) : [];
const fotos = new Map(); // anggota_id -> {data, kecil, pos, keterangan, diubah}
if (process.argv[3]) for (const f of JSON.parse(readFileSync(process.argv[3], 'utf8'))) fotos.set(f.anggota_id, { data: f.data, kecil: f.kecil, pos: f.pos, keterangan: f.keterangan, diubah: 1 });
const INFO = process.argv[4] ? JSON.parse(readFileSync(process.argv[4], 'utf8')) : [];
const fake = async (strings, ...vals) => {
  const q = strings.join('?');
  if (/FROM bacaan ORDER BY/.test(q)) return BACAAN;
  if (/FROM bacaan WHERE slug=/.test(q)) return BACAAN.filter((b) => b.slug === vals[0]);
  if (/UPDATE bacaan SET/.test(q)) { const b = BACAAN.find((x) => x.slug === vals[2]); if (b) b.isi = vals[0]; return b ? [{ slug: b.slug }] : []; }
  if (/FROM anggota a LEFT JOIN foto/.test(q)) return anggota.map((a) => { const f = fotos.get(a.id); return { ...a, foto_v: f ? f.diubah : null, foto_pos: f?.pos ?? null, foto_ket: f?.keterangan ?? null }; });
  if (/FROM foto WHERE anggota_id=/.test(q)) { const f = fotos.get(vals[0]); return f ? [{ data: /COALESCE/.test(q) ? f.kecil || f.data : f.data }] : []; }
  if (/INSERT INTO foto/.test(q)) { fotos.set(vals[0], { data: vals[1], kecil: vals[2], pos: vals[3], keterangan: vals[4] ?? fotos.get(vals[0])?.keterangan ?? null, diubah: Date.now() }); return []; }
  if (/UPDATE foto SET/.test(q)) { const f = fotos.get(vals[3]); if (f) Object.assign(f, { pos: vals[0], kecil: vals[1] ?? f.kecil, keterangan: vals[2], diubah: Date.now() }); return []; }
  if (/DELETE FROM foto/.test(q)) { fotos.delete(vals[0]); return []; }
  if (/FROM info/.test(q)) return INFO;
  if (/count\(\*\)::int AS n FROM usulan/.test(q)) return [{ n: 0 }];
  if (/INSERT INTO usulan/.test(q)) { usul.push({ id: usul.length + 1, anggota_id: vals[0], jenis: vals[1], pengirim: vals[2], kontak: vals[3], isi: vals[4], lat: vals[5], lng: vals[6], data: vals[7] ? JSON.parse(vals[7]) : null, status: 'baru', dibuat: new Date() }); return []; }
  if (/FROM usulan u/.test(q)) return usul.map((u) => ({ ...u, anggota_nama: anggota.find((a) => a.id === u.anggota_id)?.nama }));
  if (/SELECT \* FROM usulan WHERE id=/.test(q)) return usul.filter((u) => u.id === vals[0]);
  if (/SELECT (id, )?nama, jk, tahun_lahir, wafat, pasangan, alamat, telepon FROM anggota WHERE id=/.test(q)) return anggota.filter((a) => a.id === vals[0]);
  if (/UPDATE usulan SET status='disetujui'/.test(q)) { const u = usul.find((x) => x.id === vals[0]); if (u) u.status = 'disetujui'; return []; }
  if (/UPDATE usulan SET status='ditolak'/.test(q)) { const u = usul.find((x) => x.id === vals[0] && x.status === 'baru'); if (u) u.status = 'ditolak'; return []; }
  if (/UPDATE usulan SET status=\?/.test(q)) { const u = usul.find((x) => x.id === vals[1]); if (u) u.status = vals[0]; return []; }
  if (/UPDATE anggota SET nama=\?, jk=\?, tahun_lahir=/.test(q)) { const a = anggota.find((x) => x.id === vals[7]); if (a) Object.assign(a, { nama: vals[0], jk: vals[1], tahun_lahir: vals[2], wafat: vals[3], pasangan: JSON.parse(vals[4]), alamat: vals[5], telepon: vals[6] }); return []; }
  if (/INSERT INTO anggota \(parent_id, urut, nama, jk, tahun_lahir, wafat, pasangan, alamat/.test(q)) { const id = Math.max(...anggota.map((a) => a.id)) + 1; const urut = Math.max(0, ...anggota.filter((a) => a.parent_id === vals[0]).map((a) => a.urut)) + 1; anggota.push({ id, parent_id: vals[0], urut, nama: vals[2], jk: vals[3], tahun_lahir: vals[4], wafat: vals[5], pasangan: JSON.parse(vals[6]), alamat: vals[7], telepon: vals[8], lokasi_perkiraan: false }); return []; }
  if (/SELECT lat, lng, lokasi_perkiraan FROM anggota/.test(q)) return anggota.filter((a) => a.id === vals[0]);
  if (/SELECT anggota_id, lat, lng FROM usulan/.test(q)) return usul.filter((u) => u.id === vals[0]);
  if (/UPDATE anggota SET lat=/.test(q)) { const a = anggota.find((x) => x.id === vals[2]); if (a) Object.assign(a, { lat: vals[0], lng: vals[1], lokasi_perkiraan: false }); return []; }
  if (/SELECT id FROM anggota WHERE id=/.test(q)) return anggota.filter((a) => a.id === vals[0]);
  if (/INSERT INTO anggota/.test(q)) { const id = Math.max(...anggota.map((a) => a.id)) + 1; anggota.push({ id, parent_id: vals[0], urut: vals[1], nama: vals[2], jk: vals[3], tahun_lahir: vals[4], wafat: vals[5], ibu: vals[6], pasangan: JSON.parse(vals[7]), alamat: vals[8], telepon: vals[9], catatan: vals[10], lat: vals[11], lng: vals[12], wilayah: vals[13], lokasi_perkiraan: false }); return [{ id }]; }
  if (/UPDATE anggota SET/.test(q)) { const a = anggota.find((x) => x.id === vals[14]); if (!a) return []; Object.assign(a, { nama: vals[0], jk: vals[1], urut: vals[2], tahun_lahir: vals[3], wafat: vals[4], ibu: vals[5], pasangan: JSON.parse(vals[6]), alamat: vals[7], telepon: vals[8], catatan: vals[9], lat: vals[10], lng: vals[11], wilayah: vals[12], lokasi_perkiraan: vals[13] }); return [{ id: a.id }]; }
  if (/count\(\*\)::int AS n FROM anggota WHERE parent_id/.test(q)) return [{ n: anggota.filter((a) => a.parent_id === vals[0]).length }];
  if (/DELETE FROM anggota/.test(q)) { const i = anggota.findIndex((a) => a.id === vals[0] && a.parent_id); if (i < 0) return []; anggota.splice(i, 1); return [{ id: vals[0] }]; }
  throw new Error('Query tiruan belum ditangani: ' + q);
};
_setDb(fake);
process.env.ADMIN_PASSWORD ??= 'pengurus';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/data') return data(req, res);
  if (url.pathname === '/api/admin') return admin(req, res);
  if (url.pathname === '/api/usulan') return usulan(req, res);
  if (url.pathname === '/api/foto') return foto(req, res);
  if (url.pathname === '/api/bacaan') return bacaan(req, res);
  const f = join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!f.startsWith(root) || !existsSync(f)) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream');
  res.end(readFileSync(f));
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));

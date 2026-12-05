// Ubah JSON hasil ekstraksi menjadi file SQL INSERT (id eksplisit), dipecah per N baris.
import { readFileSync, writeFileSync } from 'node:fs';
const people = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const fix = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : {};
const outPrefix = process.argv[4] || '/tmp/seed';
const per = 110;
const q = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? 't' : 'f') === 't' ? 'TRUE' : 'FALSE' : `'${String(v).replace(/'/g, "''")}'`;
function jk(nama) {
  const t = nama.trim();
  if (/^(Hj\.|Ibu|Nyai|Dra\.)/i.test(t)) return 'P';
  if (/^(H\.|KH\.|HM\.|Drs\.|M\.|Moh\.?|Muh\.|Muhammad|Mohammad|Ahmad|Achmad|Ach\.|Ah\.|A\. )/.test(t)) return 'L';
  return null;
}
const idOf = {}; const rows = [];
people.forEach((p0, i) => { idOf[p0.nik] = i + 1; });
people.forEach((p0, i) => {
  const p = { ...p0, ...(fix[p0.nik] || {}) };
  rows.push(`(${i + 1},${p.parent == null ? 'NULL' : idOf[p.parent]},${p.urut},${q(p.nama)},${q(p.jk ?? jk(p.nama))},${q(p.tahun)},${p.wafat ? 'TRUE' : 'FALSE'},${q(p.ibu)},${q(JSON.stringify(p.pasangan))},${q(p.alamat)},${q(p.telepon)})`);
});
for (let c = 0; c * per < rows.length; c++) {
  writeFileSync(`${outPrefix}-${c}.sql`, `INSERT INTO anggota (id,parent_id,urut,nama,jk,tahun_lahir,wafat,ibu,pasangan,alamat,telepon) VALUES\n${rows.slice(c * per, (c + 1) * per).join(',\n')}`);
}
console.log(rows.length, 'baris');

const { db, verify, enc } = require('./_lib');
const MAX = +process.env.MAX_PELANGGARAN || 3;
module.exports = async (req, res) => {
  const t = verify((req.headers.authorization || '').slice(7));
  if (!t) return res.status(401).end();
  const b = req.body || {};
  if (b.warm) return res.json({ warm: 1 }); // pemanasan fungsi agar pelanggaran pertama tidak lambat
  const [r, c] = await Promise.all([
    db('peserta?nim=eq.' + enc(t.nim) + '&sesi=eq.' + enc(t.sesi) + '&select=nim,nama,terkunci,selesai').then(x => x.json()),
    db('pelanggaran?nim=eq.' + enc(t.nim) + '&arsip=eq.false&select=id,waktu&order=waktu.desc').then(x => x.json())
  ]);
  const p = Array.isArray(r) ? r[0] : null;
  if (!p) return res.status(401).end();
  if (p.selesai) return res.json({ jumlah: 0, batas: MAX, terkunci: true, selesai: true }); // setelah selesai tidak dicatat lagi
  const baris = Array.isArray(c) ? c : [];
  if (baris[0] && Date.now() - Date.parse(baris[0].waktu) < 5000) // kejadian ganda dalam 5 detik dianggap satu
    return res.json({ jumlah: baris.length, batas: MAX, terkunci: p.terkunci || baris.length >= MAX });
  const jumlah = baris.length + 1, terkunci = jumlah >= MAX;
  await Promise.all([
    db('pelanggaran', { method: 'POST', body: JSON.stringify({ nim: p.nim, nama: p.nama, jenis: String(b.jenis || '').slice(0, 30), detail: String(b.detail || '').slice(0, 200) }) }),
    terkunci && !p.terkunci ? db('peserta?nim=eq.' + enc(p.nim), { method: 'PATCH', body: JSON.stringify({ terkunci: true }) }) : null
  ]);
  res.json({ jumlah, batas: MAX, terkunci });
};

const { db, verify, enc } = require('./_lib');
const MAX = +process.env.MAX_PELANGGARAN || 3;
module.exports = async (req, res) => {
  const t = verify((req.headers.authorization || '').slice(7));
  if (!t) return res.status(401).end();
  const r = await (await db('peserta?nim=eq.' + enc(t.nim) + '&sesi=eq.' + enc(t.sesi) + '&select=nim,nama,terkunci,selesai')).json();
  const p = Array.isArray(r) ? r[0] : null;
  if (!p) return res.status(401).end();
  if (p.selesai) return res.json({ jumlah: 0, batas: MAX, terkunci: true, selesai: true }); // setelah selesai tidak dicatat lagi
  const b = req.body || {};
  await db('pelanggaran', { method: 'POST', body: JSON.stringify({ nim: p.nim, nama: p.nama, jenis: String(b.jenis || '').slice(0, 30), detail: String(b.detail || '').slice(0, 200) }) });
  const jumlah = (await (await db('pelanggaran?nim=eq.' + enc(p.nim) + '&arsip=eq.false&select=id')).json()).length;
  const terkunci = jumlah >= MAX;
  if (terkunci && !p.terkunci) await db('peserta?nim=eq.' + enc(p.nim), { method: 'PATCH', body: JSON.stringify({ terkunci: true }) });
  res.json({ jumlah, batas: MAX, terkunci });
};

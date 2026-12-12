const { db, verify } = require('./_lib');
const MAX = +process.env.MAX_PELANGGARAN || 3;
module.exports = async (req, res) => {
  const nim = verify((req.headers.authorization || '').slice(7));
  if (!nim) return res.status(401).end();
  await db('pelanggaran', { method: 'POST', body: JSON.stringify({ nim, jenis: String((req.body || {}).jenis || '').slice(0, 30) }) });
  const jumlah = (await (await db('pelanggaran?nim=eq.' + encodeURIComponent(nim) + '&select=id')).json()).length;
  const terkunci = jumlah >= MAX;
  if (terkunci) await db('peserta?nim=eq.' + encodeURIComponent(nim), { method: 'PATCH', body: JSON.stringify({ terkunci: true }) });
  res.json({ jumlah, batas: MAX, terkunci });
};

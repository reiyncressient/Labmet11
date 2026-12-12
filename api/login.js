const { db, sign } = require('./_lib');
module.exports = async (req, res) => {
  const { nim } = req.body || {};
  const r = await db('peserta?nim=eq.' + encodeURIComponent(String(nim || '')) + '&select=nim,nama,terkunci');
  const [p] = await r.json();
  if (!p) return res.status(401).json({ error: 'NIM tidak terdaftar' });
  res.json({ token: sign(p.nim), nim: p.nim, nama: p.nama, terkunci: p.terkunci });
};

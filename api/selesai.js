const { db, auth, enc } = require('./_lib');
module.exports = async (req, res) => {
  const p = await auth(req);
  if (!p) return res.status(401).end();
  await db('peserta?nim=eq.' + enc(p.nim), { method: 'PATCH', body: JSON.stringify({ selesai: true, terkunci: true }) });
  res.json({ ok: 1 });
};

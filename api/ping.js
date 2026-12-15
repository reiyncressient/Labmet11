const { db, verify, enc, getMode } = require('./_lib');
module.exports = async (req, res) => {
  const t = verify((req.headers.authorization || '').slice(7));
  if (!t) return res.status(401).json({ status: 'sesi_tidak_valid' });
  const r = await db('peserta?nim=eq.' + enc(t.nim) + '&sesi=eq.' + enc(t.sesi) + '&select=terkunci,selesai',
    { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ last_seen: new Date().toISOString() }) });
  const j = await r.json(); const p = Array.isArray(j) ? j[0] : null;
  if (!p) return res.status(401).json({ status: 'sesi_tidak_valid' });
  res.json({ status: p.selesai ? 'selesai' : p.terkunci ? 'terkunci' : 'ok', mode: await getMode() });
};

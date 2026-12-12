const { db } = require('./_lib');
module.exports = async (req, res) => {
  if (req.headers['x-admin'] !== process.env.ADMIN_PASSWORD) return res.status(401).end();
  if (req.method === 'POST') {
    const { nim, terkunci } = req.body;
    await db('peserta?nim=eq.' + encodeURIComponent(nim), { method: 'PATCH', body: JSON.stringify({ terkunci }) });
    return res.json({ ok: 1 });
  }
  const p = await (await db('peserta?select=nim,nama,terkunci&order=nim')).json();
const v = await (await db('pelanggaran?select=nim,jenis,waktu&order=waktu.desc&limit=3000')).json();
if (!Array.isArray(p) || !Array.isArray(v)) return res.status(500).json({ error: Array.isArray(p) ? v : p });
  res.json({ peserta: p.map(x => ({ ...x, pel: v.filter(y => y.nim === x.nim) })) });
};

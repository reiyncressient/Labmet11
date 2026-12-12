const { db, verify, hdr } = require('./_lib');
module.exports = async (req, res) => {
  const nim = verify((req.headers.authorization || '').slice(7));
  if (!nim) return res.status(401).end();
  const [p] = await (await db('peserta?nim=eq.' + encodeURIComponent(nim) + '&select=terkunci')).json();
  if (!p || p.terkunci) return res.status(403).end();
  const f = await fetch(process.env.SUPABASE_URL + '/storage/v1/object/soal/soal.pdf', { headers: hdr });
  if (!f.ok) return res.status(404).end();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.send(Buffer.from(await f.arrayBuffer()));
};

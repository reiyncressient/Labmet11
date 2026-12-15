const { hdr, auth } = require('./_lib');
module.exports = async (req, res) => {
  const p = await auth(req);
  if (!p) return res.status(401).end();
  if (p.terkunci || p.selesai) return res.status(403).end();
  const f = await fetch(process.env.SUPABASE_URL + '/storage/v1/object/soal/soal.pdf', { headers: hdr });
  if (!f.ok) return res.status(404).send(await f.text());
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.send(Buffer.from(await f.arrayBuffer()));
};

const crypto = require('crypto');
const { db, sign, enc } = require('./_lib');
const AKTIF = 50e3; // dianggap online bila ada detak dalam 50 detik terakhir
module.exports = async (req, res) => {
  const b = req.body || {}, nim = String(b.nim || '').trim(), dev = String(b.dev || '').slice(0, 64);
  const [p] = await (await db('peserta?nim=eq.' + enc(nim) + '&select=nim,nama,terkunci,selesai,last_seen,perangkat')).json();
  if (!p) return res.status(401).json({ error: 'NIM tidak terdaftar' });
  if (p.selesai) return res.status(403).json({ error: 'Ujian untuk NIM ini sudah selesai.' });
  const aktif = p.last_seen && Date.now() - Date.parse(p.last_seen) < AKTIF;
  // 1 NIM = 1 login: tolak bila sedang aktif di perangkat lain (perangkat yang sama boleh mengambil alih, mis. refresh)
  if (aktif && !(dev && dev === p.perangkat))
    return res.status(409).json({ error: 'NIM ini sedang dipakai login di perangkat lain. Hubungi pengawas.' });
  // 1 perangkat = 1 NIM: tolak bila perangkat ini terhubung ke NIM lain yang aktif atau terkunci
  if (dev) {
    const cut = new Date(Date.now() - AKTIF).toISOString();
    const q = 'peserta?perangkat=eq.' + enc(dev) + '&nim=neq.' + enc(nim) + '&selesai=eq.false&or=' + enc('(terkunci.eq.true,last_seen.gt.' + cut + ')') + '&select=nim';
    const o = await (await db(q)).json();
    if (Array.isArray(o) && o.length) return res.status(403).json({ error: 'Perangkat ini sudah dipakai NIM lain. Hubungi pengawas.' });
  }
  const sesi = crypto.randomBytes(8).toString('hex');
  await db('peserta?nim=eq.' + enc(nim), { method: 'PATCH', body: JSON.stringify({ sesi, perangkat: dev || null, last_seen: new Date().toISOString() }) });
  res.json({ token: sign(nim, sesi), nim, nama: p.nama, terkunci: p.terkunci });
};

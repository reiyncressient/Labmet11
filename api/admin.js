const { db, enc, getMode } = require('./_lib');
module.exports = async (req, res) => {
  if (req.headers['x-admin'] !== process.env.ADMIN_PASSWORD) return res.status(401).end();
  if (req.method === 'POST') {
    const { aksi, nim } = req.body || {};
    const patch = (q, b) => db(q, { method: 'PATCH', body: JSON.stringify(b) });
    const go = async r => { const x = await r; if (!x.ok) throw new Error(await x.text()); };
    const n = 'peserta?nim=eq.' + enc(nim), semua = 'peserta?nim=not.is.null';
    try {
      if (aksi === 'kunci') await go(patch(n, { terkunci: true }));
      else if (aksi === 'buka') await go(patch(n, { terkunci: false, selesai: false }));
      else if (aksi === 'selesai') { await go(patch(n, { selesai: true, terkunci: true })); await go(patch('pelanggaran?nim=eq.' + enc(nim) + '&arsip=eq.false', { arsip: true })); }
      else if (aksi === 'reset_status') await go(patch(n, { last_seen: null, sesi: null, perangkat: null }));
      else if (aksi === 'reset_status_semua') await go(patch(semua, { last_seen: null, sesi: null, perangkat: null }));
      else if (aksi === 'hapus_pelanggaran') {
        const ids = ((req.body || {}).ids || []).map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 200);
        if (!ids.length) return res.status(400).json({ error: 'tidak ada id' });
        await go(db('pelanggaran?id=in.(' + ids.join(',') + ')', { method: 'DELETE' }));
      }
      else if (aksi === 'reset_pelanggaran') await go(db('pelanggaran?id=gt.0', { method: 'DELETE' }));
      else if (aksi === 'buka_semua') await go(patch(semua, { terkunci: false, selesai: false }));
      else if (aksi === 'selesai_semua') { await go(patch(semua, { selesai: true, terkunci: true })); await go(patch('pelanggaran?arsip=eq.false', { arsip: true })); }
      else if (aksi === 'mode') {
        const nilai = (req.body || {}).nilai;
        if (!['dummy', 'asli'].includes(nilai)) return res.status(400).json({ error: 'mode tidak valid' });
        await go(db('pengaturan?on_conflict=kunci', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ kunci: 'mode', nilai }) }));
        await getMode(true);
      }
      else return res.status(400).json({ error: 'aksi tidak dikenal' });
    } catch (e) { return res.status(500).json({ error: String(e.message) }); }
    return res.json({ ok: 1 });
  }
  const p = await (await db('peserta?select=nim,nama,terkunci,selesai,last_seen&order=nim')).json();
  const v = await (await db('pelanggaran?select=id,nim,jenis,detail,waktu,arsip&order=waktu.desc&limit=1000')).json();
  if (!Array.isArray(p) || !Array.isArray(v)) return res.status(500).json({ error: Array.isArray(p) ? v : p });
  res.json({ peserta: p, pel: v, now: Date.now(), mode: await getMode(true) });
};

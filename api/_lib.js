const crypto = require('crypto');
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY || '', S = process.env.SESSION_SECRET;
// mendukung key lama (eyJ...) maupun key baru (sb_secret_...)
const hdr = { apikey: K, ...(K.startsWith('eyJ') && { Authorization: 'Bearer ' + K }) };
exports.hdr = hdr;
exports.enc = encodeURIComponent;
exports.db = (path, opt = {}) => fetch(U + '/rest/v1/' + path, { ...opt, headers: { ...hdr, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
const mac = p => crypto.createHmac('sha256', S).update(p).digest('hex');
exports.sign = (nim, sesi) => { const p = nim + '.' + Date.now() + '.' + sesi; return p + '.' + mac(p); };
exports.verify = t => {
  const a = (t || '').split('.'); if (a.length !== 4) return null;
  const h = mac(a.slice(0, 3).join('.'));
  const ok = a[3].length === h.length && crypto.timingSafeEqual(Buffer.from(a[3]), Buffer.from(h));
  return ok && Date.now() - a[1] < 8 * 3600e3 ? { nim: a[0], sesi: a[2] } : null;
};
// mode soal: 'dummy' (trial) atau 'asli'; bila tabel/baris tidak ada, otomatis dummy
let mc = { v: 'dummy', t: 0 };
exports.getMode = async fresh => {
  if (!fresh && Date.now() - mc.t < 5000) return mc.v;
  try {
    const r = await (await exports.db('pengaturan?kunci=eq.mode&select=nilai')).json();
    mc = { v: Array.isArray(r) && r[0] && r[0].nilai === 'asli' ? 'asli' : 'dummy', t: Date.now() };
  } catch (e) {}
  return mc.v;
};
// peserta yang tokennya sah DAN sesinya masih sesi aktif terakhir untuk NIM itu
exports.auth = async req => {
  const t = exports.verify((req.headers.authorization || '').slice(7));
  if (!t) return null;
  const r = await (await exports.db('peserta?nim=eq.' + encodeURIComponent(t.nim) + '&sesi=eq.' + encodeURIComponent(t.sesi) + '&select=nim,nama,terkunci,selesai')).json();
  return Array.isArray(r) && r[0] ? r[0] : null;
};

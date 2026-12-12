const crypto = require('crypto');
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY || '', S = process.env.SESSION_SECRET;
// mendukung key lama (eyJ...) maupun key baru (sb_secret_...)
const hdr = { apikey: K, ...(K.startsWith('eyJ') && { Authorization: 'Bearer ' + K }) };
exports.hdr = hdr;
exports.db = (path, opt = {}) => fetch(U + '/rest/v1/' + path, { headers: { ...hdr, 'Content-Type': 'application/json' }, ...opt });
const mac = p => crypto.createHmac('sha256', S).update(p).digest('hex');
exports.sign = nim => { const p = nim + '.' + Date.now(); return p + '.' + mac(p); };
exports.verify = t => {
  const a = (t || '').split('.'); if (a.length !== 3) return null;
  const h = mac(a[0] + '.' + a[1]);
  const ok = a[2].length === h.length && crypto.timingSafeEqual(Buffer.from(a[2]), Buffer.from(h));
  return ok && Date.now() - a[1] < 6 * 3600e3 ? a[0] : null;
};

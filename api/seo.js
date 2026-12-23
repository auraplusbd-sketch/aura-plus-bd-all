// Serves /sitemap.xml, /robots.txt and /llms.txt (see vercel.json rewrites).
// Product links come from your Google Sheet, so they update on their own.
const SITE = 'AURA PLUS BD';
const DESC = 'AURA PLUS BD - বাংলাদেশে স্মার্ট গ্যাজেট ও দৈনন্দিন পণ্য। ক্যাশ অন ডেলিভারি, ২৪-৪৮ ঘণ্টায় ডেলিভারি, ৭ দিনের রিপ্লেসমেন্ট।';
const xml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const nEn = x => String(x).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));

function parseCSV(t) {
  const rows = []; let r = [], f = '', q = false; t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f !== '' || r.length) { r.push(f); rows.push(r); }
  return rows;
}
function products(csv) {
  const rows = parseCSV(csv); if (rows.length < 2) return [];
  const h = rows[0].map(x => x.trim().toLowerCase()), out = [], seen = {};
  for (const r of rows.slice(1)) {
    const g = k => { const i = h.indexOf(k); return i < 0 ? '' : (r[i] || '').trim(); };
    const id = g('id').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    const name = g('name').replace(/[<>"`]/g, '').trim();
    const price = parseFloat(nEn(g('price')).replace(/[^\d.]/g, '')) || 0;
    if (!id || !name || !price || seen[id] || /^(no|না|false)$/i.test(g('show'))) continue;
    seen[id] = 1; out.push({ id, name, price });
  }
  return out;
}
async function get(url, ms = 8000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status); return await r.text(); }
  finally { clearTimeout(t); }
}
async function list(origin) {
  try {
    let url = process.env.SHEET_CSV_URL || '';
    if (!url) { const m = (await get(origin + '/config.js')).match(/products\s*:\s*["'`]([^"'`]+)["'`]/); url = m ? m[1] : ''; }
    return url ? products(await get(url)) : [];
  } catch (e) { return []; }
}

module.exports = async (req, res) => {
  const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  const f = String((req.query && req.query.f) || '');
  if (f === 'robots') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'public, s-maxage=3600');
    res.status(200).send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`); return;
  }
  const ps = await list(origin);
  if (f === 'sitemap') {
    const day = new Date().toISOString().slice(0, 10);
    const urls = [origin + '/'].concat(ps.map(p => origin + '/p/' + p.id));
    res.setHeader('Content-Type', 'application/xml; charset=utf-8'); res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map((u, i) => `  <url><loc>${xml(u)}</loc><lastmod>${day}</lastmod><priority>${i ? '0.8' : '1.0'}</priority></url>`).join('\n') + '\n</urlset>\n'); return;
  }
  if (f === 'llms') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'public, s-maxage=3600');
    res.status(200).send(`# ${SITE}\n\n> ${DESC}\n\n## Products\n\n` +
      (ps.length ? ps.map(p => `- [${p.name}](${origin}/p/${p.id}): ${p.price} BDT`).join('\n') : '- (no products yet)') +
      `\n\n## Info\n\n- Payment: Cash on Delivery, bKash, Nagad\n- Delivery: all over Bangladesh\n- Sitemap: ${origin}/sitemap.xml\n`); return;
  }
  res.status(404).send('Not found');
};

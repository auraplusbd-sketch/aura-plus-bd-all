// /p/<id> → server-rendered product page (name, price, image, description in the HTML itself).
// Reads products from your Google Sheet CSV, so links/shares/bots see the right product.
const SITE = 'AURA PLUS BD';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nEn = x => String(x).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const bn = n => String(n); // site shows English digits
const tk = n => bn(Number(n).toLocaleString('en-US')) + ' টাকা';
const num = x => parseFloat(nEn(x).replace(/[^\d.]/g, '')) || 0;
const clean = x => String(x).replace(/[<>"`]/g, '').trim();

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
const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/|v\/))([\w-]{11})/); return m ? m[1] : null; };
const drv = u => { const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=view&)?id=)([\w-]+)/); return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w1000' : u; };

function findProduct(csv, id, origin) {
  const rows = parseCSV(csv); if (rows.length < 2) return null;
  const h = rows[0].map(x => x.trim().toLowerCase());
  for (const r of rows.slice(1)) {
    const g = k => { const i = h.indexOf(k); return i < 0 ? '' : (r[i] || '').trim(); };
    const pid = g('id').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    if (pid !== id) continue;
    const name = clean(g('name')), p = num(g('price'));
    if (!name || !p || /^(no|না|false)$/i.test(g('show'))) return null;
    const imgs = g('images').split(/[|,\s]+/).map(z => z.trim()).filter(Boolean)
      .map(z => { const v = ytId(z); if (v) return 'https://i.ytimg.com/vi/' + v + '/hqdefault.jpg'; const u = drv(z);
        if (/^https?:\/\//.test(u)) return u;
        return /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(u) ? origin + (u[0] === '/' ? '' : '/') + u : ''; })
      .filter(u => /^https:\/\//.test(u) && !/["'<>`]/.test(u));
    const lines = (x, sp) => x.split(sp).map(z => z.trim()).filter(Boolean);
    return {
      id: pid, name, title: clean(g('title')) || name, p, o: Math.max(num(g('old_price')), p),
      img: imgs[0] || '', desc: lines(g('description'), /[|\n]/),
      cols: lines(g('colors'), /[|,]/).map(clean).filter(Boolean),
      feats: lines(g('features'), /[|\n]/).map(x => x.replace(/^[*•\-⭐✔✅]+\s*/, '').replace(/^\d+\.\s*/, '')).filter(Boolean),
      sc: /^\d+$/.test(nEn(g('stock')).trim()) ? parseInt(nEn(g('stock')).trim(), 10) : null,
      out: /^(no|না|0|false|out|out of stock|stock out|stockout|sold out|soldout|শেষ|নেই|স্টক আউট|স্টক শেষ)$/i.test(nEn(g('stock')).trim()),
    };
  }
  return null;
}

async function get(url, ms = 8000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status); return await r.text(); }
  finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = 'https://' + host;
  const id = String((req.query && req.query.id) || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  let html;
  try { html = await get(origin + '/index.html'); }
  catch (e) { res.status(502).send('Template unavailable'); return; }
  // /p/<id> is one level deeper, so make relative script paths absolute
  html = html.replace(/(<script[^>]*\ssrc=")(?![a-z]+:|\/)([^"]+\.js")/g, '$1/$2');

  let product = null;
  try {
    let url = process.env.SHEET_CSV_URL || '';
    if (!url) {
      const cfg = await get(origin + '/config.js');
      const m = cfg.match(/products\s*:\s*["'`]([^"'`]+)["'`]/); url = m ? m[1] : '';
    }
    if (url) product = findProduct(await get(url), id, origin);
  } catch (e) { /* fall through to plain page */ }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!product) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.status(product === null && id ? 404 : 200).send(html); return;
  }
  const x = product, url = origin + '/p/' + x.id;
  const descText = (x.desc.join(' ') || x.title).slice(0, 160);
  const disc = x.o > x.p ? bn(Math.round((1 - x.p / x.o) * 100)) + '% ছাড়' : '';
  const metas = [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta name="description" content="${esc(descText)}">`,
    `<meta property="og:title" content="${esc(x.title + ' - ' + SITE)}">`,
    `<meta property="og:description" content="${esc(descText)}">`,
    `<meta property="og:type" content="product">`,
    `<meta property="og:url" content="${esc(url)}">`,
    x.img ? `<meta property="og:image" content="${esc(x.img)}">` : '',
    `<meta name="twitter:card" content="${x.img ? 'summary_large_image' : 'summary'}">`,
    `<meta property="product:price:amount" content="${x.p}">`,
    `<meta property="product:price:currency" content="BDT">`,
    '<script type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Product', name: x.name, description: descText,
      image: x.img ? [x.img] : undefined, sku: x.id, brand: { '@type': 'Brand', name: SITE },
      offers: { '@type': 'Offer', url, priceCurrency: 'BDT', price: String(x.p),
        availability: 'https://schema.org/' + (x.out ? 'OutOfStock' : 'InStock') },
    }).replace(/</g, '\\u003c') + '</script>',
  ].join('\n');

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(x.name + ' - ' + SITE)}</title>`)
    .replace(/<meta property="og:title"[^>]*>/, '').replace(/<meta property="og:type"[^>]*>/, '')
    .replace(/<meta name="description"[^>]*>/, '').replace(/<meta property="og:description"[^>]*>/, '')
    .replace('</head>', metas + '\n</head>')
    .replace('<div class="crumb">হোম</div>', `<div class="crumb"><a href="/" style="color:var(--p);text-decoration:none">← হোম</a> / ${esc(x.name)}</div>`)
    .replace('<span class="tag"></span>', `<span class="tag">${esc(disc)}</span>`)
    .replace('<img id="mi" alt="">', `<img id="mi" alt="${esc(x.name)}"${x.img ? ` src="${esc(x.img)}"` : ''}>`)
    .replace('<h1></h1>', `<h1>${esc(x.title)}</h1>`)
    .replace('<span class="now" id="pn"></span><span class="old"></span><span class="save"></span>',
      `<span class="now" id="pn">${tk(x.p)}</span>` + (x.o > x.p ? `<span class="old">${tk(x.o)}</span><span class="save">সাশ্রয় ${tk(x.o - x.p)}</span>` : ''))
    .replace('<strong id="tp"></strong>', `<strong id="tp">${tk(x.p)}</strong>`)
    .replace('<div class="opts" id="cols"></div>',
      `<div class="opts" id="cols">${(x.cols.length ? x.cols : ['স্ট্যান্ডার্ড']).map((c, i) => `<button class="opt${i ? '' : ' on'}">${esc(c)}</button>`).join('')}</div>`)
    .replace(/<p><\/p>(\s*)<ul class="feat"><\/ul>/, () =>
      `<p>${x.desc.map(esc).join('<br>')}</p>$1<ul class="feat">${x.feats.map(f => `<li><svg class="i"><use href="#ck"/></svg><span>${esc(f)}</span></li>`).join('')}</ul>`.replace('$1', '\n    '))
    .replace('<div class="oos" id="oos" hidden></div>', x.out ? '<div class="oos" id="oos">⛔ এই পণ্যটির স্টক শেষ<small>দুঃখিত, এই মুহূর্তে অর্ডার করা যাচ্ছে না</small></div>' : '<div class="oos" id="oos" hidden></div>')
    .replace('<div class="stock"></div>', `<div class="stock">${x.out ? '● স্টক শেষ' : (x.sc != null ? '● স্টকে আছে — মোট ' + bn(x.sc) + 'টি বাকি' : '● স্টকে আছে — দ্রুত অর্ডার করুন')}</div>`);

  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
};

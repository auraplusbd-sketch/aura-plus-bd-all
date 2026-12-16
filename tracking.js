/* =====================================================
   AURA PLUS BD - tracking.js
   সব ট্র্যাকিং কোড এই এক ফাইলে। এডিট করতে শুধু এখানে বদলান।
   ===================================================== */

var TRACK = {
  TIKTOK_PIXEL_ID: 'DCGVVOBC77U3TBBALLQ0',
  META_PIXEL_ID: '1691332799316692',      // Meta Pixel ID বসান (না থাকলে ফাঁকা রাখুন)
  GA_ID: 'G-CKDBSJN3NS',              // Google Analytics ID, যেমন G-XXXXXXXXXX (না থাকলে ফাঁকা)
  CURRENCY: 'BDT',
  ORDER_EVENT: 'CompletePayment' // চাইলে 'PlaceAnOrder' করুন
};

/* ---------- TikTok Pixel ---------- */
if (TRACK.TIKTOK_PIXEL_ID) {
!function (w, d, t) {
  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};

  ttq.load(TRACK.TIKTOK_PIXEL_ID);
  ttq.page();
}(window, document, 'ttq');
}

/* ---------- Meta Pixel (ID দিলে চালু হবে) ---------- */
if (TRACK.META_PIXEL_ID) {
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', TRACK.META_PIXEL_ID);
fbq('track', 'PageView');
}

/* ---------- Google Analytics (ID দিলে চালু হবে) ---------- */
if (TRACK.GA_ID) {
  (function () {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + TRACK.GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', TRACK.GA_ID);
  })();
}

/* ---------- ইভেন্ট পাঠানোর সাধারণ ফাংশন ---------- */
(function () {
  var MAP = {
    ViewContent:      { tt: 'ViewContent',      fb: 'ViewContent',      ga: 'view_item' },
    AddToCart:        { tt: 'AddToCart',        fb: 'AddToCart',        ga: 'add_to_cart' },
    InitiateCheckout: { tt: 'InitiateCheckout', fb: 'InitiateCheckout', ga: 'begin_checkout' },
    Order:            { tt: TRACK.ORDER_EVENT,  fb: 'Purchase',         ga: 'purchase' }
  };

  function send(evt, contents, value, orderId) {
    var m = MAP[evt], cur = TRACK.CURRENCY;
    var ids = contents.map(function (c) { return c.content_id; });
    var num = contents.reduce(function (a, c) { return a + (c.quantity || 1); }, 0);
    try {
      if (window.ttq && TRACK.TIKTOK_PIXEL_ID) {
        ttq.track(m.tt, { contents: contents, content_type: 'product', value: value, currency: cur });
      }
    } catch (e) {}
    try {
      if (window.fbq && TRACK.META_PIXEL_ID) {
        fbq('track', m.fb, { content_ids: ids, content_type: 'product', contents: contents.map(function (c) { return { id: c.content_id, quantity: c.quantity || 1 }; }), num_items: num, value: value, currency: cur });
      }
    } catch (e) {}
    try {
      if (window.gtag && TRACK.GA_ID) {
        gtag('event', m.ga, {
          currency: cur, value: value, transaction_id: orderId || undefined,
          items: contents.map(function (c) { return { item_id: c.content_id, item_name: c.content_name, price: c.price, quantity: c.quantity || 1 }; })
        });
      }
    } catch (e) {}
  }

  // কার্টের নাম থেকে পণ্যের ID বের করা
  function pid(name) {
    try {
      var k = Object.keys(PR).find(function (k) { return name === PR[k].n || name.indexOf(PR[k].n + ' (') === 0; });
      if (k) return k;
    } catch (e) {}
    return name;
  }

  function item(name, price, qty) {
    return { content_id: pid(name), content_type: 'product', content_name: name, quantity: qty, price: price };
  }

  /* 1) ViewContent - পণ্যের পেজ খুললে */
  var lastView = null;
  function viewIfProduct() {
    var id = location.hash.slice(1);
    if (typeof PR === 'undefined' || !id) { lastView = null; return !id; }
    var x = PR[id];
    if (!x) return false;            // পণ্যের ডাটা এখনো লোড হয়নি
    if (lastView === id) return true;
    lastView = id;
    send('ViewContent', [{ content_id: id, content_type: 'product', content_name: x.n, quantity: 1, price: x.p }], x.p);
    return true;
  }

  var _render = window.render;
  if (typeof _render === 'function') {
    window.render = function () {
      var r = _render.apply(this, arguments);
      try { viewIfProduct(); } catch (e) {}
      return r;
    };
  }
  var tries = 0, iv = setInterval(function () {
    var done = false;
    try { done = viewIfProduct(); } catch (e) {}
    if (done || ++tries > 20) clearInterval(iv);
  }, 500);

  /* 2) AddToCart - কার্টে যোগ করলে */
  var _add = window.add;
  if (typeof _add === 'function') {
    window.add = function (n, p, k) {
      var r = _add.apply(this, arguments);
      try { send('AddToCart', [item(n, p, k)], p * k); } catch (e) {}
      return r;
    };
  }

  /* 3) InitiateCheckout - অর্ডার ফর্ম (কার্ট) খুললে */
  var _openCart = window.openCart;
  if (typeof _openCart === 'function') {
    window.openCart = function () {
      try {
        if (typeof cart !== 'undefined' && cart.length) {
          send('InitiateCheckout',
            cart.map(function (c) { return item(c.n, c.p, c.q); }),
            cart.reduce(function (a, c) { return a + c.p * c.q; }, 0));
        }
      } catch (e) {}
      return _openCart.apply(this, arguments);
    };
  }

  /* 4) অর্ডার সম্পন্ন - ফর্ম সাবমিট হলে */
  var lastOrder = null;
  var _sendOrder = window.sendOrder;
  if (typeof _sendOrder === 'function') {
    window.sendOrder = function (d) {
      try {
        if (d && d.oid !== lastOrder) {
          lastOrder = d.oid;
          var list = (typeof cart !== 'undefined' ? cart : []).map(function (c) { return item(c.n, c.p, c.q); });
          send('Order', list, Number(d.total) || 0, d.oid);
        }
      } catch (e) {}
      return _sendOrder.apply(this, arguments);
    };
  }
})();

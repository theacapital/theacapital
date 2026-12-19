/* Thea OS: turns the home page into a desktop. All content is read from the normal page, which stays in the DOM. */
(function () {
  if (window.__tos) return; window.__tos = 1;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var SS = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var params = new URLSearchParams(location.search);
  if (params.has('simple')) LS('tos', 'off');
  if (params.has('os')) LS('tos', 'on');
  var phone = function () { return window.matchMedia('(max-width:760px)').matches; };
  var LOGO = '/favicon.svg';
  var WORK = { vazhi: '/work/vazhi/', aarva: '/work/aarva/', celestia: '/work/celestia/', slick: '/work/slick/', 'slick-partner': '/work/slick-partner/', coastal: '/work/coastal/', 'coastal-website': '/work/coastal/', brammahs: '/work/brammahs/' };
  var CLIENT = { coastal: 1, 'coastal-website': 1, brammahs: 1 };

  /* projects, read from the page */
  var P = qa('#apps .overview a.ov').map(function (a) {
    var id = a.getAttribute('href').slice(1), art = document.getElementById(id) || document.createElement('div');
    var h3 = q('h3', art); var name = h3 ? h3.childNodes[0].textContent.trim() : q('b', a).textContent;
    return {
      id: id, name: name, short: q('b', a).textContent, sub: q('small', a).textContent, icon: q('img', a).getAttribute('src'),
      ac: (art.getAttribute && (art.getAttribute('style') || '').replace(/.*--ac:\s*([^;]+).*/, '$1')) || '#2F6BFF',
      kind: q('.kind', art) ? q('.kind', art).textContent : '', tag: q('.tagline', art) ? q('.tagline', art).textContent : '',
      desc: q('.desc', art) ? q('.desc', art).textContent : '', meta: qa('.meta span', art).map(function (s) { return s.textContent; }).filter(function (t, i, l) { return t && l.indexOf(t) === i; }).slice(0, 5),
      shots: qa('.shots img', art).slice(0, 4).map(function (i) { return { src: i.getAttribute('src'), alt: i.getAttribute('alt') || '' }; }),
      type: CLIENT[id] ? 'web' : 'app', href: WORK[id]
    };
  });
  P.splice(P.length - 1, 0, { id: 'sreelaxme', name: 'Sree Laxme Jewellery', short: 'Sree Laxme', sub: 'Client website', icon: '/sreelaxme/logo-mark.svg', ac: '#0B3D2B',
    kind: 'Jewellery showroom · Dharapuram', tag: 'A 60-year jewellery legacy, now with a 3D showroom online.',
    desc: 'A website with a walk-through 3D showroom, 150+ jewels by category, the live 22K gold and silver rate, BIS 916 details, real Google reviews and an admin panel the shop updates itself.',
    meta: ['3D showroom', 'Live gold rate', 'Admin panel'], shots: [{ src: '/sreelaxme/img/storefront-facade.webp', alt: 'Sree Laxme Jewellery storefront' }], type: 'web', href: '/sreelaxme/' });

  var PR = [
    ['app', 'Mobile app · Starter', 'Up to 8 screens · Android + iPhone', '₹79,999', '₹1,49,999', '$1,999', '$3,499', '47% off'],
    ['app', 'Mobile app · Business', 'Up to 25 screens, admin panel', '₹1,99,999', '₹3,49,999', '$4,499', '$7,999', '43% off'],
    ['web', 'Website · Starter', 'Up to 5 pages, mobile-first', '₹7,999', '₹14,999', '$199', '$399', '47% off'],
    ['web', 'Website · Business', 'Up to 15 pages, blog, SEO', '₹19,999', '₹34,999', '$499', '$899', '43% off'],
    ['bill', 'Billing · Basic', 'GST bills, stock, reports', '₹9,999', '₹19,999', '$249', '$499', '50% off'],
    ['bill', 'Billing · Pro', 'Multi-counter, barcode, cloud', '₹29,999', '₹49,999', '$749', '$1,299', '40% off']
  ];

  var SVG = {
    proj: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    price: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M6 4h12M6 9h12M6 4c7 0 7 9 0 9h0l9 7"/></svg>',
    term: '<svg viewBox="0 0 24 24" fill="none" stroke="#22D3EE" stroke-width="2.2"><path d="m5 7 5 5-5 5M12 18h7"/></svg>',
    blog: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.4z"/></svg>',
    story: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 21s-7-4.4-9.3-9A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 9.3 6c-2.3 4.6-9.3 9-9.3 9z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    svc: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 2 3 7l9 5 9-5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/></svg>'
  };
  var APPS = {
    welcome: { t: 'Welcome', bg: '#0b1220', i: '<img src="' + LOGO + '" alt="" style="width:70%;height:70%;object-fit:contain">' },
    projects: { t: 'Projects', bg: 'linear-gradient(135deg,#22D3EE,#2F6BFF)', i: SVG.proj },
    prices: { t: 'Prices', bg: 'linear-gradient(135deg,#4ade80,#0e8f78)', i: SVG.price },
    terminal: { t: 'Terminal', bg: '#0b1220', i: SVG.term },
    story: { t: 'Our story', bg: 'linear-gradient(135deg,#f472b6,#7c5cff)', i: SVG.story },
    services: { t: 'Services', bg: 'linear-gradient(135deg,#7c5cff,#2F6BFF)', i: SVG.svc, href: '/services/' },
    blog: { t: 'Blog', bg: 'linear-gradient(135deg,#f59e0b,#ef4444)', i: SVG.blog, href: '/blog/' },
    contact: { t: 'Contact', bg: 'linear-gradient(135deg,#22D3EE,#2F6BFF)', i: SVG.mail },
    chat: { t: 'Chat', bg: '#25D366', i: SVG.chat, wa: 1 }
  };
  var ic = function (k) { var a = APPS[k]; return '<span class="ic" style="background:' + a.bg + '">' + a.i + '</span>'; };
  var pic = function (p) { return '<span class="ic" style="background:' + p.ac + '"><img src="' + esc(p.icon) + '" alt="" loading="lazy"></span>'; };

  /* build the OS */
  var root = document.createElement('div'); root.id = 'tos'; root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Thea OS: Thea Capital website');
  var now = new Date();
  var hm = function () { var d = new Date(); return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  var day = function () { return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }); };
  root.innerHTML =
    '<div class="orb" style="left:55%;top:5%;width:520px;height:520px;background:#2F6BFF"></div><div class="orb" style="left:-8%;top:60%;width:420px;height:420px;background:#22D3EE;animation-delay:-6s"></div>' +
    '<div class="mb"><b><img src="' + LOGO + '" alt="">Thea OS</b><button class="hm" data-open="projects">Projects</button><button class="hm" data-open="prices">Prices</button><a class="hm" href="/blog/">Blog</a><a class="hm" href="/ta/">தமிழ்</a><a class="hm" href="/hi/">हिंदी</a>' +
    '<div class="r"><span class="on">● Online</span><span class="hm ck">' + hm() + '</span><button class="sv" data-simple title="Show the normal page">Simple view</button></div></div>' +
    '<div class="home"><div class="clock"><div class="tm ck">' + hm() + '</div><div class="dt">' + day() + '</div></div>' +
    '<div class="wg"><div><div class="k">THEA CAPITAL</div><div class="n">' + P.length + '</div>projects live</div><div><div class="n">₹7,999</div>offers from</div></div>' +
    '<div class="dk">' + ['projects', 'prices', 'terminal', 'story', 'services', 'blog', 'contact', 'chat'].map(function (k) { return '<button class="di" data-open="' + k + '">' + ic(k) + APPS[k].t + '</button>'; }).join('') + '</div></div>' +
    '<div class="dock">' + ['projects', 'prices', 'chat', 'terminal'].map(function (k) { return '<button data-open="' + k + '" data-tip="' + APPS[k].t + '" aria-label="' + APPS[k].t + '">' + ic(k) + '</button>'; }).join('') +
    '<span class="sp"></span>' + P.slice(0, 3).map(function (p) { return '<button class="xtra" data-proj="' + p.id + '" data-tip="' + esc(p.short) + '" aria-label="' + esc(p.name) + '">' + pic(p) + '</button>'; }).join('') + '</div>';

  var Z = 20, wins = {}, offs = 0;
  function bounds() { return { w: root.clientWidth, h: root.clientHeight }; }
  function focus(w) { qa('.win', root).forEach(function (x) { x.classList.remove('fo'); }); w.classList.add('fo'); w.style.zIndex = ++Z; }
  function dock() { qa('.dock button[data-open]', root).forEach(function (b) { b.classList.toggle('r', !!wins[b.getAttribute('data-open')]); }); }
  function win(key, title, html, o) {
    o = o || {};
    if (wins[key]) { focus(wins[key]); return wins[key]; }
    var b = bounds(), w = Math.min(o.w || 520, b.w - 40), h = Math.min(o.h || 420, b.h - 120);
    var x = o.x != null ? o.x : Math.max(120, (b.w - w) / 2 + offs), y = o.y != null ? o.y : Math.max(50, (b.h - h) / 2 - 30 + offs);
    offs = (offs + 26) % 130;
    var el = document.createElement('div'); el.setAttribute('role', 'dialog'); el.className = 'win' + (o.cls ? ' ' + o.cls : '');
    el.setAttribute('aria-label', title);
    el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    el.innerHTML = '<div class="tb"><button class="cb" aria-label="Close"><i class="c"></i></button><i class="m"></i><i class="z"></i><span>' + esc(title) + '</span><button class="x2" aria-label="Close">×</button></div><div class="bd">' + html + '</div>';
    root.appendChild(el); wins[key] = el; focus(el); dock();
    var close = function () { el.remove(); delete wins[key]; dock(); };
    qa('.tb .cb,.tb .x2', el).forEach(function (c) { c.onclick = function (e) { e.stopPropagation(); close(); }; });
    el.addEventListener('pointerdown', function () { focus(el); });
    drag(el, q('.tb', el));
    if (o.init) o.init(el, close);
    return el;
  }
  function drag(el, h) {
    var sx, sy, ox, oy, on = false;
    h.addEventListener('pointerdown', function (e) { if (phone() || e.target.closest('button')) return; on = true; sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; h.setPointerCapture(e.pointerId); h.style.cursor = 'grabbing'; });
    h.addEventListener('pointermove', function (e) { if (!on) return; var b = bounds(); el.style.left = Math.min(b.w - 80, Math.max(-el.offsetWidth + 120, ox + e.clientX - sx)) + 'px'; el.style.top = Math.min(b.h - 60, Math.max(34, oy + e.clientY - sy)) + 'px'; });
    h.addEventListener('pointerup', function () { on = false; h.style.cursor = ''; });
  }

  /* apps */
  var waOpen = function () { var a = document.createElement('a'); a.setAttribute('data-wa', ''); a.href = 'https://wa.me/919159889998'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); };
  var mailOpen = function (subj) { var a = document.createElement('a'); a.href = 'mailto:admin@theacapital.in' + (subj ? '?subject=' + encodeURIComponent(subj) : ''); a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); };
  var OPEN = {
    welcome: function () {
      win('welcome', 'Welcome', '<div class="wl"><div class="lg"><img src="' + LOGO + '" alt="Thea Capital logo"></div><div><div class="eb">App &amp; web studio · Tamil Nadu</div><h2>We build apps, websites<br>&amp; billing software.</h2></div></div>' +
        '<p>' + esc((q('.hero p') || {}).textContent || '') + '</p><p>' + P.length + ' projects live. Launch offers from <b style="color:#fff">₹7,999</b>.</p>' +
        '<div class="row"><button class="bt p" data-open="projects">Open Projects</button><button class="bt" data-open="prices">See prices</button><button class="bt w" data-open="chat">Start a project</button></div>', { w: 540, h: 330, x: phone() ? 0 : Math.max(130, bounds().w / 2 - 330), y: phone() ? 0 : 74 });
    },
    projects: function (filter) {
      var grid = function (f) { return P.filter(function (p) { return !f || f === 'all' || p.type === f; }).map(function (p) { return '<button data-proj="' + p.id + '">' + pic(p) + esc(p.short) + '<small>' + esc(p.sub) + '</small></button>'; }).join(''); };
      win('projects', 'Projects', '<div class="tabs"><button class="a" data-f="all">All</button><button data-f="app">Apps</button><button data-f="web">Client work</button></div><div class="gr">' + grid('all') + '</div>', {
        w: 520, h: 400, init: function (el) { qa('.tabs button', el).forEach(function (b) { b.onclick = function () { qa('.tabs button', el).forEach(function (x) { x.classList.remove('a'); }); b.classList.add('a'); q('.gr', el).innerHTML = grid(b.getAttribute('data-f')); }; }); }
      });
    },
    prices: function () {
      var cards = function (usd) { return PR.map(function (r) { return '<div class="pc"><div class="nm">' + r[1] + '</div><div class="v">' + (usd ? r[5] : r[3]) + '<s>' + (usd ? r[6] : r[4]) + '</s></div><div class="o">' + r[7] + '</div><div style="font-size:11.5px;margin-top:4px">' + r[2] + '</div><button class="bt w" data-quote="' + esc(r[1]) + '">Get this</button></div>'; }).join(''); };
      win('prices', 'Prices', '<div class="ph"><div><h3 style="font-size:17px">Launch offers</h3><div style="font-size:12px">Full details on the <a href="/services/" style="color:#22D3EE">Services page</a></div></div><div class="cur"><button class="a" data-c="inr">₹</button><button data-c="usd">$</button></div></div><div class="pg3">' + cards(false) + '</div>', {
        w: 660, h: 540, init: function (el) { qa('.cur button', el).forEach(function (b) { b.onclick = function () { qa('.cur button', el).forEach(function (x) { x.classList.remove('a'); }); b.classList.add('a'); q('.pg3', el).innerHTML = cards(b.getAttribute('data-c') === 'usd'); }; }); }
      });
    },
    terminal: function () {
      win('terminal', 'Terminal — thea@studio', '<div class="out"></div><form><span class="p">thea@studio ~ %</span><input aria-label="Type a command" autocomplete="off" spellcheck="false"></form>', {
        w: 560, h: 340, cls: 'term', x: phone() ? 0 : 130, y: phone() ? 0 : bounds().h - 440, init: function (el) {
          var out = q('.out', el), inp = q('input', el), body = q('.bd', el);
          var line = function (h) { var d = document.createElement('div'); d.innerHTML = h; out.appendChild(d); body.scrollTop = body.scrollHeight; };
          var CMD = {
            help: function () { line('<span class="dm">commands:</span> whoami · projects · prices · contact · story · open &lt;project&gt; · simple · clear'); },
            whoami: function () { line('Thea Capital: apps, websites &amp; billing software · Tamil Nadu, India'); },
            projects: function () { line('<span class="dm">' + P.map(function (p) { return p.id; }).join('  ') + '</span>'); line('<span class="dm">try:</span> open ' + P[0].id); },
            prices: function () { PR.forEach(function (r) { line(r[1].padEnd(24, ' ').replace(/ /g, '&nbsp;') + '<span class="ok">' + r[3] + '</span> <span class="dm"><s>' + r[4] + '</s></span>'); }); OPEN.prices(); },
            contact: function () { line('WhatsApp +91 91598 89998 · <a href="mailto:admin@theacapital.in">admin@theacapital.in</a>'); },
            story: function () { OPEN.story(); line('<span class="ok">✓</span> opened Our story'); },
            simple: function () { off(); },
            clear: function () { out.innerHTML = ''; },
            open: function (a) { var p = P.filter(function (x) { return x.id === a || x.short.toLowerCase() === (a || '').toLowerCase(); })[0]; if (p) { proj(p.id); line('<span class="ok">✓</span> opened ' + esc(p.name)); } else line('not found: ' + esc(a || '') + ' <span class="dm">(try: projects)</span>'); }
          };
          var run = function (s) { line('<span class="p">thea@studio ~ %</span> ' + esc(s)); var a = s.trim().split(/\s+/); if (!a[0]) return; (CMD[a[0].toLowerCase()] || function () { line('command not found: ' + esc(a[0]) + ' <span class="dm">(type help)</span>'); })(a.slice(1).join(' ')); };
          q('form', el).onsubmit = function (e) { e.preventDefault(); var v = inp.value; inp.value = ''; run(v); };
          var seq = ['whoami', 'ls projects', 'deliver --website', 'help'];
          var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
          var i = 0;
          (function next() {
            if (i >= seq.length || !document.body.contains(el)) { if (!phone()) inp.focus({ preventScroll: true }); return; }
            var s = seq[i++], fake = function () {
              if (s === 'ls projects') { line('<span class="p">thea@studio ~ %</span> ls projects'); CMD.projects(); }
              else if (s === 'deliver --website') { line('<span class="p">thea@studio ~ %</span> deliver --website'); line('<span class="ok">✓</span> design &nbsp;<span class="ok">✓</span> build &nbsp;<span class="ok">✓</span> launch &nbsp;<span class="dm">(2–3 weeks)</span>'); }
              else run(s);
              setTimeout(next, reduce ? 0 : 500);
            };
            if (reduce) return fake();
            var d = document.createElement('div'); d.innerHTML = '<span class="p">thea@studio ~ %</span> <span class="ty"></span>'; out.appendChild(d); var ty = q('.ty', d), k = 0;
            var t = setInterval(function () { ty.textContent = s.slice(0, ++k); if (k >= s.length) { clearInterval(t); setTimeout(function () { d.remove(); fake(); }, 220); } }, 55);
          })();
        }
      });
    },
    story: function () {
      var s = q('#story'); var h = s ? qa('p', s).map(function (p) { return '<p>' + esc(p.textContent) + '</p>'; }).join('') : '';
      win('story', 'Our story', '<div class="eb">Why “Thea”?</div><h3 style="font-size:20px;margin-top:6px">Built with the care we would want for her.</h3>' + h, { w: 460, h: 330 });
    },
    contact: function () {
      win('contact', 'Contact', '<h3 style="font-size:20px">Let\'s talk</h3><p>App projects, partnerships or questions about any of our apps. We reply within a few hours.</p>' +
        '<div class="row"><button class="bt w" data-open="chat">WhatsApp · +91 91598 89998</button><button class="bt" data-mail="">Email · admin@theacapital.in</button></div><p style="margin-top:16px">Based in Tamil Nadu, India.</p>', { w: 470, h: 280 });
    },
    chat: function () { waOpen(); },
    services: function () { location.href = '/services/'; },
    blog: function () { location.href = '/blog/'; }
  };
  function proj(id) {
    var p = P.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    win('p-' + id, p.name, '<div class="pj"><div class="hd">' + pic(p) + '<div><div class="kd">' + esc(p.kind) + '</div><h3>' + esc(p.name) + '</h3><div class="tg">' + esc(p.tag) + '</div></div></div>' +
      (p.meta.length ? '<div class="chips">' + p.meta.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div>' : '') +
      '<p>' + esc(p.desc) + '</p>' +
      (p.shots.length ? '<div class="shots">' + p.shots.map(function (s) { return '<img src="' + esc(s.src) + '" alt="' + esc(s.alt) + '">'; }).join('') + '</div>' : '') +
      '<div class="row">' + (p.href ? '<a class="bt p" href="' + p.href + '">' + (p.id === 'sreelaxme' ? 'Visit the website' : 'Read the case study') + '</a>' : '') + '<button class="bt w" data-quote="' + esc(p.type === 'app' ? 'a mobile app like ' + p.short : 'a website like ' + p.short) + '">Want this for your business?</button></div></div>',
      { w: 600, h: 500 });
  }

  /* click routing */
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open],[data-proj],[data-quote],[data-simple],[data-mail]'); if (!t) return;
    if (t.hasAttribute('data-simple')) return off();
    if (t.hasAttribute('data-mail')) return mailOpen('Project enquiry');
    if (t.hasAttribute('data-quote')) { return waOpen(); }
    if (t.hasAttribute('data-proj')) return proj(t.getAttribute('data-proj'));
    var k = t.getAttribute('data-open'); if (APPS[k] && APPS[k].href) { location.href = APPS[k].href; return; }
    if (OPEN[k]) OPEN[k]();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !root.isConnected || q('.tch-o.open') || q('.twa-panel.open')) return;
    var top = qa('.win', root).sort(function (a, b) { return (+b.style.zIndex) - (+a.style.zIndex); })[0]; if (top) q('.tb .cb', top).click();
  });

  /* notification after a few seconds */
  function notify() {
    if (!root.isConnected || SS('tosn')) return; SS('tosn', 1);
    var n = document.createElement('div'); n.className = 'nt'; n.setAttribute('role', 'status');
    n.innerHTML = '<b>Thea Capital</b> · now<br>We\'re online. Tap to chat on WhatsApp.';
    n.onclick = function () { n.remove(); waOpen(); }; root.appendChild(n); setTimeout(function () { n.remove(); }, 7000);
  }

  /* on / off */
  var pill;
  function on() {
    LS('tos', 'on'); if (pill) pill.remove();
    document.documentElement.classList.add('tos-on'); document.body.appendChild(root);
    var main = qa('body > :not(#tos):not(script):not(style)'); main.forEach(function (n) { if (!n.className || String(n.className).indexOf('tw') !== 0 && String(n.className).indexOf('tch') !== 0) n.setAttribute('inert', ''); });
    if (!SS('tosb') && !window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
      SS('tosb', 1);
      var bt = document.createElement('div'); bt.className = 'boot';
      bt.innerHTML = '<div class="bx"><div class="lg"><img src="' + LOGO + '" alt=""></div><div class="t">Thea OS</div><div class="s">APPS · WEBSITES · BILLING</div><div class="bar"><div></div></div><div class="ln"></div></div>';
      root.appendChild(bt);
      var L = ['<span style="color:#4ade80">✓</span> loading projects… ' + P.length + ' found', '<span style="color:#4ade80">✓</span> loading prices… offers live', '<span style="color:#22D3EE">›</span> starting desktop'], li = 0;
      var tl = setInterval(function () { if (li < L.length) q('.ln', bt).innerHTML += (li ? '<br>' : '') + L[li++]; }, 380);
      setTimeout(function () { clearInterval(tl); bt.classList.add('h'); setTimeout(function () { bt.remove(); }, 500); start(); }, 1500);
    } else start();
  }
  function start() { if (!phone()) OPEN.welcome(); setTimeout(notify, phone() ? 2500 : 4000); }
  function off() {
    LS('tos', 'off'); root.remove(); document.documentElement.classList.remove('tos-on');
    qa('[inert]').forEach(function (n) { n.removeAttribute('inert'); });
    Object.keys(wins).forEach(function (k) { wins[k].remove(); delete wins[k]; });
    pill = document.createElement('button'); pill.className = 'tos-open'; pill.type = 'button';
    pill.innerHTML = '<img src="' + LOGO + '" alt="">Open Thea OS'; pill.onclick = on; document.body.appendChild(pill);
  }
  setInterval(function () { qa('.ck', root).forEach(function (c) { c.textContent = hm(); }); }, 15000);

  /* bots, no-JS readers and users who chose Simple view keep the normal page */
  var bot = /bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent) && !params.has('os');
  if (LS('tos') === 'off' || bot) off(); else on();
})();

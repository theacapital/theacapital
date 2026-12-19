#!/usr/bin/env python3
"""Build the Sree Laxme Jewellery site for its own domain.

  python3 build.py site  OUT_DIR   -> full website for sreelaxmejewellery.com
  python3 build.py soon  OUT_DIR   -> 'coming soon' holding page (hidden from Google)
  python3 build.py redirect        -> turn theacapital.in/sreelaxme/ into redirects to the new domain

OUT_DIR is the checkout of the sreelaxmejewellery GitHub repository.
"""
import json, os, re, shutil, sys
from datetime import date

DOMAIN = 'sreelaxmejewellery.com'
URL = 'https://' + DOMAIN + '/'
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, '..', '..', 'sreelaxme'))
PHONE = '+91-90432-41387'

LD = {
  "@context": "https://schema.org", "@type": "JewelryStore",
  "name": "Sree Laxme Jewellery", "slogan": "A Timeless Tradition",
  "url": URL, "image": URL + "og-image.jpg", "logo": URL + "logo.svg",
  "telephone": PHONE, "foundingDate": "2008",
  "founder": [{"@type": "Person", "name": "D. Prabhakar"}, {"@type": "Person", "name": "P. Kalpana"}],
  "address": {"@type": "PostalAddress", "streetAddress": "104, Vasantha Road, M.S.P. Nagar",
              "addressLocality": "Dharapuram", "addressRegion": "Tamil Nadu", "postalCode": "638656", "addressCountry": "IN"},
  "hasMap": "https://www.google.com/maps/search/?api=1&query=Sree+Laxme+Jewellery+Vasantha+Road+Dharapuram",
  "priceRange": "₹₹", "currenciesAccepted": "INR"}

HEAD_EXTRA = f'''<link rel="canonical" href="{URL}">
<link rel="icon" href="logo-mark.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Sree Laxme Jewellery">
<meta property="og:title" content="Sree Laxme Jewellery · Dharapuram · A Timeless Tradition">
<meta property="og:description" content="Gold, diamond and silver jewellery in Dharapuram. A 60-year legacy in the jewellery trade, BIS hallmarked 916 gold.">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}og-image.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
'''

def clean(out):
    os.makedirs(out, exist_ok=True)
    for n in os.listdir(out):
        if n in ('.git', 'README.md'): continue
        p = os.path.join(out, n)
        shutil.rmtree(p) if os.path.isdir(p) and not os.path.islink(p) else os.remove(p)

def og_image(out):
    from PIL import Image
    im = Image.open(os.path.join(SRC, 'img', 'storefront-facade.webp')).convert('RGB')
    w, h = im.size; th = int(w * 630 / 1200)
    top = max(0, (h - th) // 2)
    im.crop((0, top, w, top + th)).resize((1200, 630), Image.LANCZOS).save(os.path.join(out, 'og-image.jpg'), quality=85)

def common(out):
    open(os.path.join(out, 'CNAME'), 'w').write(DOMAIN + '\n')
    open(os.path.join(out, '.nojekyll'), 'w').write('')

def site(out):
    clean(out)
    for n in os.listdir(SRC):
        s = os.path.join(SRC, n); d = os.path.join(out, n)
        shutil.copytree(s, d) if os.path.isdir(s) else shutil.copy2(s, d)
    p = os.path.join(out, 'index.html'); t = open(p, encoding='utf-8').read()
    old = '<meta name="robots" content="noindex">\n'
    assert t.count(old) == 1, 'noindex tag not found'
    t = t.replace(old, HEAD_EXTRA)
    open(p, 'w', encoding='utf-8').write(t)
    common(out); og_image(out)
    open(os.path.join(out, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: {URL}sitemap.xml\n')
    open(os.path.join(out, 'sitemap.xml'), 'w').write(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f'  <url><loc>{URL}</loc><lastmod>{date.today().isoformat()}</lastmod></url>\n</urlset>\n')
    open(os.path.join(out, '404.html'), 'w').write(
        '<!doctype html><meta charset="utf-8"><title>Sree Laxme Jewellery</title>'
        '<meta http-equiv="refresh" content="0;url=/"><a href="/">Sree Laxme Jewellery</a>\n')

SOON = '''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sree Laxme Jewellery · Dharapuram</title><meta name="robots" content="noindex">
<link rel="icon" href="logo-mark.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Space+Grotesk:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{--g:#e3bd62}*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;padding:32px 16px;text-align:center;color:#e8f0ea;font-family:'Space Grotesk',system-ui,sans-serif;
background:radial-gradient(70% 50% at 50% 0%,rgba(63,167,122,.35),transparent 70%),linear-gradient(180deg,#0b3d2b,#082f22 45%,#05241a)}
img{width:min(260px,60vw);height:auto}
h1{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:clamp(30px,7vw,48px);color:var(--g);margin:22px 0 8px}
p{color:#a7c2b4;line-height:1.6;max-width:34em;margin:0 auto}
a{display:inline-block;margin-top:26px;padding:13px 22px;border-radius:999px;background:#25D366;color:#05241a;font-weight:600;text-decoration:none}
small{display:block;margin-top:22px;color:#a7c2b4}
</style></head><body><main>
<img src="logo.svg" alt="Sree Laxme Jewellery · Timeless Tradition">
<h1>Our new website opens soon</h1>
<p>A 60-year legacy in the jewellery trade, in Dharapuram since 2008. Gold, diamond and silver jewellery.</p>
<a href="https://wa.me/919043241387?text=Hello%20Sree%20Laxme%20Jewellery!">Chat on WhatsApp</a>
<small>104, Vasantha Road, M.S.P. Nagar, Dharapuram · 090432 41387</small>
</main></body></html>
'''

def soon(out):
    clean(out); common(out)
    for n in ('logo.svg', 'logo-mark.svg'): shutil.copy2(os.path.join(SRC, n), out)
    open(os.path.join(out, 'index.html'), 'w').write(SOON)
    open(os.path.join(out, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')

def redirect():
    def stub(path, target):
        open(path, 'w').write(f'<!doctype html><meta charset="utf-8"><title>Sree Laxme Jewellery</title>'
            f'<meta name="robots" content="noindex"><link rel="canonical" href="{target}">'
            f'<meta http-equiv="refresh" content="0;url={target}"><script>location.replace("{target}"+location.hash)</script>'
            f'<a href="{target}">{target}</a>\n')
    keep = {'index.html', 'admin'}
    for n in os.listdir(SRC):
        if n in keep: continue
        p = os.path.join(SRC, n); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    for n in os.listdir(os.path.join(SRC, 'admin')):
        os.remove(os.path.join(SRC, 'admin', n))
    stub(os.path.join(SRC, 'index.html'), URL)
    stub(os.path.join(SRC, 'admin', 'index.html'), URL + 'admin/')

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else ''
    if mode == 'site': site(sys.argv[2])
    elif mode == 'soon': soon(sys.argv[2])
    elif mode == 'redirect': redirect()
    else: sys.exit(__doc__)
    print('done:', mode)

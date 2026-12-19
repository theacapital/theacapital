# Sree Laxme Jewellery: launch kit for sreelaxmejewellery.com

The site is edited in `sreelaxme/` and published from the separate repo `sreelaxmejewellery` (GitHub Pages, custom domain).

1. Before launch (holding page, sets up DNS and HTTPS): `python3 build.py soon ../../../sreelaxmejewellery`, commit, push.
2. Launch: `python3 build.py site ../../../sreelaxmejewellery`, commit, push.
3. After the new domain loads over HTTPS: `python3 build.py redirect` here, commit, push.
   theacapital.in/sreelaxme/ (and /admin/) then forward to the new domain.

GoDaddy DNS for sreelaxmejewellery.com:
- A @ 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (remove GoDaddy's default "Parked" A record)
- CNAME www -> <github-account>.github.io

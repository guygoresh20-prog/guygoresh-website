# guygoresh.com

Website for **Guy Goresh Singer**, Jewish wedding and chuppah singer, Los Angeles, performing nationwide.
Owner: Guy Goresh. Plain static site: no build step, no framework, no monthly fees.

## Files
- `index.html` – the whole page (HTML + CSS + small script)
- `img/` – photos (WebP + JPEG fallback), `og.jpg` share image
- `robots.txt`, `sitemap.xml` – for Google
- `CNAME` – custom domain for GitHub Pages
- `docs/` – DNS backup and launch/rollback notes

## Rules
- No prices anywhere on the site. Price questions go to a phone call with Guy.
- No street address (Google Business Profile is a service-area business). City only: Los Angeles, CA.
- No invented reviews, stock photos or placeholder text.

## Contact form
Posts to FormSubmit (`https://formsubmit.co/ajax/guygoresh20@gmail.com`), which emails each inquiry to guygoresh20@gmail.com.
The first submission triggers a one-time activation email to that inbox. Spam protection: honeypot field `_honey`.
If sending fails, the visitor sees the phone number and email instead.

## Hosting and DNS
Registrar and DNS stay at GoDaddy. Hosting: GitHub Pages from this repo (`main`, root).
Launch DNS (GoDaddy): turn off forwarding; A @ -> 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; CNAME www -> guygoresh20-prog.github.io. Keep TXT and _dmarc records.
Backup of the DNS before launch: `docs/dns-backup-2026-12-13.md`.

**Launched 2026-12-13:** repo made public, Pages enabled (main, root, custom domain guygoresh.com), GoDaddy forwarding to Instagram removed, DNS set as above. Rollback: in GoDaddy, set the A @ records back to the backup values and re-add forwarding to https://www.instagram.com/guy.goresh/ (302).

## Editing
Change text or photos in `index.html` / `img/`, commit to `main`; GitHub Pages republishes in about a minute.

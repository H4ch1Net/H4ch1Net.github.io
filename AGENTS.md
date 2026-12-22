# h4ch1.net - AGENTS.md

## Stack
- Static HTML, rendered at build time. React 19 is a dev dependency used only as a template
  language (`renderToStaticMarkup`). No React code reaches the browser.
- Vite 8 for the dev server and bundling, with one local plugin (`scripts/static-pages.js`).
- Zero runtime dependencies. Browser code is hand-written JavaScript modules.
- Plain CSS. No Tailwind, no component library, no animation or 3D library.
- Self-hosted fonts in `public/fonts/` (Barlow, Barlow Semi Condensed, JetBrains Mono; Latin
  subsets, SIL OFL). No third-party requests of any kind: the content policy blocks them.
- Deployed to GitHub Pages at h4ch1.net by `.github/workflows/deploy.yml` on push to `main`.

## Commands
```bash
npm run dev      # dev server on localhost:5173
npm test         # unit tests (node --test)
npm run check    # tests + build + check of the built pages; must pass before committing
```
Also look at the change at a desktop width and at about 390px, in light and dark, and once with
reduced motion on.

## File structure
```
public/
  fonts/            woff2 files + OFL.txt
  work/             project captures, <name>-1600.webp and <name>-800.webp
  cards/            1200x630 link-preview images, one per page
src/
  content/
    site.js         everything that is not a project: profile, hero, experience, results, contact
    projects.js     the seven featured projects and the shorter "Also built" list
    logs/*.md       log entries
  site/             JSX templates: Layout, Home, Pages (project, logs, 404), render (routes)
  rack/
    switch.js       port state, link events, syslog lines (no DOM)
    ios.js          the console's commands and parser (no DOM)
    rope.js         cable physics (no DOM)
    markup.js       draws the rack as an SVG string; used by the build and by the browser
    client.js       dragging, keyboard, animation loop, console input
  client/main.js    browser entry: CSS imports, light switch, copy button, loads the rack
  styles/           base.css (tokens, shared), rack.css (hero), pages.css (everything else)
  Reflection.jsx/css  an unrelated coursework page, not part of the site or the build
scripts/            static-pages.js, check-dist.js, make-images.js
tests/              node --test files
```

## Content
All page copy lives in `src/content/`. Editing it never needs a change to a template.

**Log entries:** add one `.md` file to `src/content/logs/` (see `_template.md`). Files starting with
`_` are skipped. The Logs page and its links only exist when there is at least one entry.

**Adding a project:**
1. Add an entry to `PROJECTS` in `projects.js` with a free switch port from 1 to 23.
2. Capture the real program at 1600x1000 and save it as WebP at 1600 and 800 pixels wide in
   `public/work/`. Use sample or simulated data and check that nothing personal is visible.
3. Give it a cable color in `src/styles/base.css` (`.c-<id>`).
4. Run `npx -y -p playwright node scripts/make-images.js` to draw its link-preview card.
5. Run `npm run check`. The tests fail if any of these is missing.

**Résumé (not done yet):** when a portfolio-safe PDF is ready, add it as `public/resume.pdf` and turn
the `CONTACT.resume` line in `Home.jsx` into a link to `/resume.pdf`.

## Content rules
- Accuracy: every claim must match the résumé or a public repo. No embellishment, no false precision,
  and no authorship claims about the site itself. Projects say when they were AI-assisted, when they
  were team work, and what they are based on.
- Pictures are captures of the real programs. Do not replace them with mockups.
- No em dashes in visible text (tested).
- Never commit `job-hunter`'s `criteria.yaml` or any file containing personal pay floor / scoring
  weights to this repo, public or not.
- Never commit API keys, tokens, or `.env` files. Check `git log -p` for a given file before making
  any previously-private repo public.
- The résumé linked from this site is a portfolio-safe version (name, email, LinkedIn, GitHub only; no
  phone number, no home address). The full résumé is never committed here.
- Location appears only as "Southern California". The LinkedIn link is labeled "LinkedIn"; don't
  print the full-name address as visible text (tested).
- job-hunter intentionally has no GitHub link ("Private repo") until its history is verified clean of
  personal config.
- Certificates are verified through external links only (cyberskyline.com, TestOut, CompTIA
  CertMetrics). Do NOT commit certificate PDFs/PNGs; their filenames leak full-name PII.
- Keep the verify links in `site.js` exactly as they are (CERTS, HONORS, NCL_SEASONS, COMPETITIONS).

## About me (use this content accurately)
- Name: Mauro / Handle: H4ch1Net
- CS student at California State University, San Bernardino (CSUSB), B.S. Computer Science
  anticipated 2029 (Dean's List, College of Natural Sciences, Spring 2026)
- Dual-enrolled at College of the Desert (COD), A.S. in Computer Information Systems anticipated 2027
- IT Apprentice at Eisenhower Health, with roles from Service Desk (Jun 2024) through Systems
  Administrator (Jun 2025 - present)
- President, CODIS Cybersecurity Club (COD's competitive cyber team)
- CTF competitor: MetaCTF, SkillBit Flash CTF, Vegetable CTF, NCL (Diamond tier)
- 1st place college division, Inland Empire Mayors Cyber Cup 2025; Team MVP, NASA NCAS 2026
- Aiming for software engineering roles
- Bilingual: English and Spanish

## Design system
The look comes from a wiring closet: painted wall, dark equipment, label-maker tape, and patch
cables. Each project owns one cable color, and that color follows it from the rack to its card, its
page and its link preview.

- Colors are tokens at the top of `base.css`, each written once with `light-dark()`. The page follows
  the system setting; the Lights switch in the header overrides it by setting `data-theme`.
- Color belongs to the cables, the mats behind captures, and link lights. Text and buttons stay in
  the ink colors. Green means "link is up" and nothing else.
- Type: Barlow for text, Barlow Semi Condensed 600 for headings and labels, JetBrains Mono only for
  terminal text.
- Corners are 4px. Structure comes from rules and space, not from boxes or shadows.
- Text must pass WCAG AA in both themes. Status is never shown by color alone.

## Coding rules
- Templates are JSX: use `className`, no inline `style={{}}` (the content policy blocks it).
- Anything the rack knows how to do should live in `switch.js` or `ios.js` and have a test.
- `markup.js` must give the same picture in the build and the browser, so the page does not jump when
  the script loads. It ships two sizes in the HTML; CSS shows the one that fits.
- Every animation stops when nothing is moving or the rack is off screen, and respects
  `prefers-reduced-motion`.
- Pages must work without JavaScript. Controls that need it start `hidden`.
- Default to zero new dependencies. Prefer a small hand-written function over a library.
- The inline theme script in `Layout.jsx` is the only inline script the policy allows; its hash is
  computed during the build.
- Formatting: Prettier with no semicolons, single quotes, 120 columns.

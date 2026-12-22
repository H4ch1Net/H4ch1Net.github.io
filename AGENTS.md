# h4ch1.net - AGENTS.md

## Stack

- Static HTML, rendered at build time. React 19 is a dev dependency used only as a template
  language (`renderToStaticMarkup`). No React code reaches the browser.
- Vite 8 for the dev server and bundling, with one local plugin (`scripts/static-pages.js`).
- Zero runtime dependencies. Browser code is hand-written JavaScript modules.
- Plain CSS. No Tailwind, no component library, no animation or 3D library in the browser.
- Self-hosted fonts in `public/fonts/` (Geist, JetBrains Mono; Latin subsets, SIL OFL). No
  third-party requests of any kind: the content policy blocks them.
- The hero and contact pictures are rendered in Blender by `art/route.py`. The files are committed, so
  the build never needs Blender.
- Deployed to GitHub Pages at h4ch1.net by `.github/workflows/deploy.yml` on push to `main`.

## Commands

```bash
npm run dev      # dev server on localhost:5173
npm test         # unit tests (node --test)
npm run check    # tests + build + check of the built pages; must pass before committing
```

Also look at the change at a desktop width and at about 390px.

## File structure

```
art/
  trace.py          runs the rover's program in its simulator and records where it goes
  route.json        that recording
  rover.py          a model of the rover, built from photos of the real one
  route.py          the Blender scene: the rover and its route on concrete, as a long-exposure photo
  develop.py        turns the renders into public/render/
public/
  fonts/            woff2 files + OFL.txt
  render/           the pictures made by art/, AVIF with a WebP fallback
  work/             project captures at 1600 and 800 pixels wide (`-card` ones are closer crops), and the
                    photos and clips of the real rover
  cards/            1200x630 link-preview images, one per page
src/
  content/
    site.js         everything that is not a project page: hero, setup tool, background, results, contact
    projects.js     the projects, in three groups: lead, ai and more
    route.json      the rover's route for the map on its page, written by art/trace.py
    logs/*.md       log entries
  site/             JSX templates: Layout, Home, Pages (project, results, logs, 404), RouteMap, render (routes)
  client/main.js    all the browser code: CSS imports, the copy button and the clips
  styles/           base.css (tokens, shared pieces), pages.css (everything else)
  Reflection.jsx/css  an unrelated coursework page, not part of the site or the build
scripts/            static-pages.js, check-dist.js, make-shots.py, make-clips.py, make-images.js
tests/              node --test files
```

## Content

All page copy lives in `src/content/`. Editing it never needs a change to a template.

**Log entries:** add one `.md` file to `src/content/logs/` (see `_template.md`). Files starting with
`_` are skipped. The Logs page and its links only exist when there is at least one entry.

**Adding a project:**

1. Add an entry to `PROJECTS` in `projects.js`. `group: 'lead'` is for work written mostly by hand and
   gets the most room. `'ai'` is a card and needs a section on how it was tested. `'more'` is one line.
2. Capture the real program at double pixel density, in its dark theme. Use sample or simulated data
   and check that nothing personal is visible.
3. Add two lines to `scripts/make-shots.py`: the whole screen at 16:10, and a 5:3 `-card` crop of the
   part worth reading at half size. Then run it.
4. Run `npx -y -p playwright node scripts/make-images.js` to draw its link-preview card.
5. Run `npm run check`. The tests fail if any of these is missing.

**Résumé (not done yet):** when a portfolio-safe PDF is ready, add it as `public/resume.pdf` and turn
the `CONTACT.resume` line in `Home.jsx` into a link to `/resume.pdf`.

## Content rules

- Accuracy: every claim must match the résumé or a public repo. No embellishment, no false precision,
  and no authorship claims about the site itself. Projects say how much AI wrote, when they
  were team work, and what they are based on.
- Lead with software. The site is for software engineering roles; IT work is background, not the pitch.
- Code shown on a page is copied exactly from the public repo it links to. Update it when that changes.
- The rover's route comes from a simulator that was not checked against the real rover. Say so.
- Photos and clips never show a person, a name, an email address or an invite link. Team photos stay
  off the site. `scripts/make-clips.py` edits the clips and leaves out sound and metadata.
- Project pictures are captures of the real programs. Do not replace them with mockups.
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

Dark, precise and quiet. One picture made from real data sets the scene, code and captures of the real
programs do the talking, and the type stays out of the way.

- Dark only. Colors are tokens at the top of `base.css`: ground #0a0a0a, raised #121313, ink #f0f1f0,
  body #b9bcbb, muted #8d9190, hairlines #232525.
- The accent is #00e38c. It means the rover's route, focus, or a result that was reached: the top tier,
  the "after" row. Never use it for headings, buttons or decoration.
- Type: Geist, weight 500 for headings with tight tracking, 400 for text. JetBrains Mono only for
  terminal text. Sentence case everywhere; no uppercase labels.
- Structure comes from hairlines and space. Captures get a 1px border and a 10px radius, never a
  colored frame, a tilt or a fake browser window.
- No drawn illustrations, mascots, novelty controls or jokes in the interface.
- Text must pass WCAG AA. Status is never shown by color alone.

## Photos

```bash
pip install bpy==5.3.1 pillow
python art/trace.py path/to/NCAS26-RedGiant-Jarvis   # only when the rover's program changes
python art/route.py renders/ hero --scale 0.33       # quick look
python art/route.py renders/                         # all four, about 15 minutes on 4 cores
python art/develop.py renders/
```

Frame new views so the place where text goes is bare floor, then darken it with a gradient in CSS.

## Coding rules

- Templates are JSX: use `className`, no inline `style={{}}` (the content policy blocks it).
- Clips have no sound. They play only while on screen, always have a pause button, and wait for a click
  if the visitor asked for less motion or less data.
- Motion is small and short. The map on the rover page draws its route once, in under five seconds, and
  is simply there with `prefers-reduced-motion`.
- Pages must work without JavaScript. Controls that need it start `hidden`.
- Default to zero new dependencies. Prefer a small hand-written function over a library.
- No inline scripts. The content policy blocks them.
- Formatting: Prettier with no semicolons, single quotes, 120 columns.

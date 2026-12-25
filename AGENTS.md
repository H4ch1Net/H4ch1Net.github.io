# h4ch1.net - AGENTS.md

## Stack

- Static HTML, rendered at build time. React 19 is a dev dependency used only as a template
  language (`renderToStaticMarkup`). No React code reaches the browser.
- Vite 8 for the dev server and bundling, with one local plugin (`scripts/static-pages.js`).
- Zero runtime dependencies. Browser code is plain JavaScript modules, no framework.
- Plain CSS. No Tailwind, no component library, no animation or 3D library in the browser. The live
  rover and the badges are drawn by our own small WebGL2 code in `src/client/`.
- Self-hosted fonts in `public/fonts/` (Archivo, Geist, JetBrains Mono; Latin subsets, SIL OFL). No
  third-party requests of any kind: the content policy blocks them.
- The hero and contact pictures are rendered in Blender by `art/route.py`. The files are committed, so
  the build never needs Blender.
- Deployed to GitHub Pages at h4ch1.net by `.github/workflows/deploy.yml` on push to `main`.

## Commands

```bash
npm run dev      # dev server on localhost:5173
npm test         # unit tests (node --test)
npm run check    # tests + build + check of the built pages; must pass before committing
node scripts/smoke.js   # after a build: opens it in a real browser (needs `npm install --no-save playwright`)
```

Also look at the change at a desktop width and at about 390px.

## File structure

```
art/
  trace.py          runs the rover's program in its simulator and records where it goes
  route.json        that recording, with every turn made exact
  rover.py          a model of the rover, built from photos of the real one
  web.py            packs that model for the browser: src/client/scene/rover.bin
  route.py          the Blender scene: the rover and its route on concrete, as a long-exposure photo
  develop.py        turns the renders into public/render/
public/
  fonts/            woff2 files + OFL.txt
  render/           the pictures made by art/, AVIF with a WebP fallback; `screen-light` is a screen's light on the floor
  medals/           a still of every badge
  work/             project captures at 1600 and 800 pixels wide (`-card` ones are closer crops), and the
                    photos and clips of the real rover; `loop-` ones are recordings of the apps
  cards/            1200x630 link-preview images, one per page
src/
  content/
    site.js         everything that is not a project page: hero, setup tool, background, results, contact
    projects.js     the projects, in three groups: lead, ai and more
    route.json      the list of moves the rover's program saves, written by art/trace.py
    logs/*.md       log entries
  site/             JSX templates: Layout, Home, Pages (project, results, logs, 404), RouteViewer, Medal, render (routes)
  lib/              code used both by the build and in the browser: run.js moves the rover
  client/main.js    starts everything: CSS imports, the copy button, clips, charts, scene, badges
  client/scene/     the live rover: hero.js (home page), viewer.js (rover page), index.js (drawing)
  client/medals.js  the badges
  styles/           base.css (tokens, shared pieces), pages.css (everything else)
  Reflection.jsx/css  an unrelated coursework page, not part of the site or the build
scripts/            static-pages.js, check-dist.js, smoke.js, and make-*: shots, clips, loops, medals, images
tests/              node --test files
```

## Content

All page copy lives in `src/content/`. Editing it never needs a change to a template.

**Log entries:** add one `.md` file to `src/content/logs/` (see `_template.md`). Files starting with
`_` are skipped. The Logs page and its links only exist when there is at least one entry.

**Adding a project:**

1. Add an entry to `PROJECTS` in `projects.js`. `group: 'lead'` is for work written mostly by hand and
   gets the most room. `'ai'` gets a screen of its own on the home page and needs a `loop`, a `part` and a
   section on how it was tested. `'more'` is one line.
2. Capture the real program at double pixel density, in its dark theme. Use sample or simulated data
   and check that nothing personal is visible.
3. Add two lines to `scripts/make-shots.py`: the whole screen at 16:10, and a 5:3 `-card` crop of the
   part worth reading at half size. Then run it.
4. For a `loop`, add its steps to `scripts/make-loops.js` and record the app in use.
5. Run `node scripts/make-images.js` to draw its link-preview card.
6. Run `npm run check`. The tests fail if any of these is missing.

**Résumé:** `public/resume.pdf`, one page, linked from the top of the home page and the contact section.
When it changes, check the dates, skills and numbers in `site.js` and `projects.js` against it.

## Content rules

- Accuracy: every claim must match the résumé or a public repo. No embellishment, no false precision,
  and no authorship claims about the site itself. Projects made with AI carry a small "AI assisted" badge,
  nothing louder. Projects also say when they were team work and what they are based on.
- Lead with software. The site is for software engineering roles; IT work is background, not the pitch.
- Code shown on a page is copied exactly from the public repo it links to. Update it when that changes.
- Only the rover's planned route is ever drawn. The simulator drifts off it and the real rover did not, so a
  simulated track is never shown as what happened. The live scene is labeled as an animation.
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
  expected December 2028 (Dean's List, College of Natural Sciences, Spring 2026)
- Dual-enrolled at College of the Desert (COD), A.S. in Computer Information Systems anticipated 2027
- IT Apprentice at Eisenhower Health, with roles from Service Desk (Jun 2024) through Systems
  Administrator (Jun 2025 - present)
- President, CODIS Cybersecurity Club (COD's competitive cyber team)
- CTF competitor: MetaCTF, SkillBit Flash CTF, Vegetable CTF, NCL (Diamond tier)
- 1st place college division, Inland Empire Mayors Cyber Cup 2025; Team MVP, NASA NCAS 2026
- Looking for a software engineering internship for summer 2027
- Bilingual: English and Spanish

## Design system

A dark floor at night, lit like a photo. The rover and its route open the page and close it. In between,
every project shows itself working. Movement is there to show how something works, never as decoration.

- Dark only. Colors are tokens at the top of `base.css`: ground #0a0a0a, raised #121313, ink #f0f1f0,
  body #b9bcbb, muted #8d9190, hairlines #232525.
- The accent is #00e38c. It means the rover's route, focus, or a result that was reached, such as the
  "after" row. Never use it for headings, buttons or decoration. The light under a project's recording
  takes its color from that app.
- Type: Archivo, a little wide, weight 600 for headings with tight tracking. Geist 400 for text. JetBrains
  Mono only for code and terminal text. Sentence case everywhere; no uppercase labels.
- Structure comes from hairlines and space. Captures get a 1px border and a 10px radius, never a
  colored frame, a tilt or a fake browser window. On phones the recordings show a closer crop, so they can be read.
- Results are badges in the material they are named after: gold, platinum, bronze, diamond, steel. Run
  `scripts/make-medals.js` after adding one.
- One thing to play with: the visitor drives the rover at the end of the scene. It follows the program's own
  rules (it saves its moves, stops at the tape and undoes them to go home).
- No drawn illustrations, mascots, other novelty controls or jokes in the interface. No custom cursors, typed
  text, loading screens, particles or text that fades in block by block.
- Text must pass WCAG AA. Status is never shown by color alone.

## Photos

```bash
pip install bpy==5.3.1 pillow
python art/trace.py path/to/NCAS26-RedGiant-Jarvis   # only when the rover's program changes
python art/route.py renders/ hero --scale 0.33       # quick look
python art/route.py renders/                         # all of them, about 12 minutes on 4 cores
python art/develop.py renders/
python art/web.py                                    # only when rover.py changes
```

The live scene fades in over the `hero` render and has to line up with it, so `src/client/scene/hero.js`
and `VIEWS` in `art/route.py` must agree on the camera.

Frame new views so the place where text goes is bare floor, then darken it with a gradient in CSS.

## Coding rules

- Templates are JSX: use `className`, no inline `style={{}}` (the content policy blocks it).
- Clips have no sound. They play only while on screen, always have a pause button, and wait for a click
  if the visitor asked for less motion or less data.
- Nothing waits for motion: name, role, buttons and badges are readable from the first paint. The page
  scrolls normally; the scroll position only decides what the scene shows.
- With `prefers-reduced-motion`, data saving, no WebGL2 or no JavaScript, visitors get the renders, stills
  and charts in their final state, and none of the scene is downloaded. `scripts/smoke.js` checks this.
- The scene stops when it is off screen, the tab is hidden or nothing in it moves, and draws fewer pixels on
  slow devices. Without a graphics chip, or if the browser takes the graphics away, the picture comes back.
  To see the scene in a headless browser, do what `graphics` in `scripts/smoke.js` does.
- Pages must work without JavaScript. Controls that need it start `hidden`.
- Default to zero new dependencies. Prefer a small hand-written function over a library.
- No inline scripts. The content policy blocks them.
- Formatting: Prettier with no semicolons, single quotes, 120 columns.

# h4ch1.net

My portfolio: **[h4ch1.net](https://h4ch1.net)**

[![A network switch in close-up, one green cable among black ones, with the headline: I write software for the networks I work on.](public/cards/home.jpg)](https://h4ch1.net)

## How it works

The site is plain HTML, written at build time. React is used only as a template language during the
build, so nothing from it reaches the browser. What does is under 1 kB of JavaScript (gzipped), and
every page can be read without it.

The switch on the home page is a render, not a photo. It is modeled in Python, down to the eight gold
contacts in each jack, and rendered with Blender from [`art/switch.py`](art/switch.py). The link lights blink by swapping in a second render with those
lights off, so the glow on the metal goes with them.

| Path | What it is |
|---|---|
| `src/content/` | All the words: projects, experience, results, log entries |
| `src/site/` | Page templates (JSX), rendered to HTML |
| `src/client/main.js` | All the browser code |
| `src/styles/` | Plain CSS |
| `art/` | The Blender scene and the script that exports its renders |
| `scripts/static-pages.js` | Vite plugin that renders the pages, sitemap and content policy |
| `scripts/check-dist.js` | Checks the built pages for dead links, missing alt text and more |
| `scripts/make-shots.py` | Cuts the project captures to size |
| `scripts/make-images.js` | Draws the link-preview cards and icons |

## Working on it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run check    # tests, production build, then a check of the built pages
```

**Change some text:** edit `src/content/site.js` or `src/content/projects.js`.

**Publish a log entry:** copy `src/content/logs/_template.md` to a new file and fill it in. The Logs
page and its menu link appear once there is at least one entry.

**Add a project:** see "Adding a project" in [AGENTS.md](AGENTS.md).

Pushing to `main` runs the checks and deploys to GitHub Pages.

## License

Code is under the [MIT License](LICENSE). Fonts in `public/fonts/` are under the SIL Open Font
License (see `public/fonts/OFL.txt`), and so is the label font in `art/`. The Argus captures show a project built on
[gods-eye-view](https://github.com/bilawalsidhu/gods-eye-view) by Bilawal Sidhu (MIT).

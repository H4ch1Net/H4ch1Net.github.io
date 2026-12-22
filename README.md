# h4ch1.net

My portfolio: **[h4ch1.net](https://h4ch1.net)**

[![The home page: a patch panel with one labeled cable per project, plugged into a 24-port switch.](public/cards/home.jpg)](https://h4ch1.net)

Each patch cable is a project. Pull one out and its link light goes off, the switch logs it, and
`show interfaces status` changes. The console under the rack takes Cisco IOS style commands, with
abbreviations, `?` help and tab completion. One cable is tagged "do not plug in".

## How it works

The site is plain HTML, written at build time. React is used only as a template language during the
build, so nothing from it reaches the browser. What does is about 11 kB of JavaScript (gzipped) for
the rack, the light switch and the copy button, and every page can be read without it.

| Path | What it is |
|---|---|
| `src/content/` | All the words: projects, experience, results, log entries |
| `src/site/` | Page templates (JSX), rendered to HTML |
| `src/rack/` | The hero: switch model, console, cable physics, drawing |
| `src/client/main.js` | Browser entry point |
| `src/styles/` | Plain CSS, with light and dark colors written together |
| `scripts/static-pages.js` | Vite plugin that renders the pages, sitemap and content policy |
| `scripts/check-dist.js` | Checks the built pages for dead links, missing alt text and more |
| `scripts/make-images.js` | Draws the link-preview cards and icons |

The switch model and the console have no DOM code in them, so they are tested directly with Node's
own test runner.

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
License (see `public/fonts/OFL.txt`). The Argus captures show a project built on
[gods-eye-view](https://github.com/bilawalsidhu/gods-eye-view) by Bilawal Sidhu (MIT).

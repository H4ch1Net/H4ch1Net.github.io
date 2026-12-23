# h4ch1.net

My portfolio: **[h4ch1.net](https://h4ch1.net)**

[![A LEGO rover on a dark floor with its route glowing green behind it, and the headline: I'm Mauro. I build software.](public/cards/home.jpg)](https://h4ch1.net)

## How it works

The site is plain HTML, written at build time. React is used only as a template language during the
build, so nothing from it reaches the browser. There are no runtime dependencies, and every page can be
read without JavaScript.

The picture on the home page is a render of real data. [`art/trace.py`](art/trace.py) runs the program
from my [rover project](https://github.com/H4ch1Net/NCAS26-RedGiant-Jarvis) in its simulator and records
where the rover goes. [`art/route.py`](art/route.py) then draws that route in Blender as a long-exposure
photo. The rover is modeled from photos of the real one
in [`art/rover.py`](art/rover.py).

A live version then takes over from the picture. [`src/client/scene/`](src/client/scene) draws the same rover
and floor with WebGL2 and no 3D library. Scrolling plays the whole run: out along the route, then home by undoing its
list of moves, the way the real program does. After that you can drive it yourself. Visitors who ask for less
motion, or whose device has no graphics chip, get the picture.

| Path                      | What it is                                                       |
| ------------------------- | ---------------------------------------------------------------- |
| `src/content/`            | All the words: projects, experience, results, log entries        |
| `src/site/`               | Page templates (JSX), rendered to HTML                           |
| `src/client/`             | The browser code: clips, charts, badges and the live scene       |
| `src/styles/`             | Plain CSS                                                        |
| `art/`                    | Records the rover's route and renders it with the rover          |
| `scripts/static-pages.js` | Vite plugin that renders the pages, sitemap and content policy   |
| `scripts/check-dist.js`   | Checks the built pages for dead links, missing alt text and more |
| `scripts/make-shots.py`   | Cuts the project captures to size                                |
| `scripts/smoke.js`        | Opens the built site in a browser and checks the live parts      |
| `scripts/make-images.js`  | Draws the link-preview cards and icons                           |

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

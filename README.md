# AI Knowledge Hub

A personal knowledge website for your AI tools, knowledge articles, and podcasts.

## Quick start

Open `index.html` in a browser to view the site. No build step required.

## Adding content

Edit `data.js` to add your items:

- **tools** — AI tools (apps, APIs, services)
- **knowledge** — Articles, guides, reference materials
- **podcasts** — AI-focused podcasts

Each item needs:

- `title` — Name
- `description` — Short summary
- `url` — Link (use `#` if none)
- `tags` — Array of tags (optional) for search and filtering

## Features

- **Learning paths** — Pick a goal, a starting level and a weekly pace to get a week-by-week plan with something to do at every step. Swap steps, track progress, add it to your calendar or share it as a link. The paths are in `learning-path.js`; their titles must match `data.js`
- **Stack check** — Say what you need AI for and which plans you have to see the monthly total, which tools overlap, a cheaper set that does the same jobs, and what is missing. Nothing is sent anywhere. Prices are in `tool-facts.js`, each with its source page and one checked date: re-read the sources and update `CHECKED` together
- **Search** — Instant filter across tools, knowledge, and podcasts (full card actions: rate, stack, I Use This, Want to Try)
- **Dark mode** — Toggle in the top-right; preference is saved
- **Auth** — Login, register, Google OAuth (see [auth-setup.html](auth-setup.html) for setup). Sessions last 7 days
- **Responsive** — Works on desktop and mobile

## GitHub Pages deployment

The repo includes a GitHub Actions workflow that deploys on every push to `main`.

**Setup:**

1. Create a new repo on GitHub (e.g. `ai-knowledge-hub`).
2. Push this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```
3. Go to **Settings → Pages** in the repo.
4. Under "Build and deployment", set **Source** to **GitHub Actions**.
5. After the workflow runs, your site will be at `https://YOUR_USERNAME.github.io/YOUR_REPO/`.

## Vercel deployment

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New** → **Project**.
3. Import the `hondoentertainment/AIKnowledgeBase` repo.
4. Leave the default settings (no build command, output directory = root).
5. Click **Deploy**.

Pushes to `main` will auto-deploy to production. PRs get preview URLs.

## Checks

Every pull request runs `node ux-agents.js all` and the browser tests (`npm test`). Every Monday a workflow checks all links, updates `lastVerified` on the ones that work, and redeploys. GitHub pauses scheduled workflows after 60 days without activity; turn it back on under **Actions → Weekly Link Check**.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run locally, add content, and submit changes. The [architecture](ARCHITECTURE.md) and [agent pipeline](docs/AGENTS.md) are documented for contributors.

## Other hosting

- **Netlify** — Drag-and-drop the folder or connect a repo
- **Any static host** — Upload the files

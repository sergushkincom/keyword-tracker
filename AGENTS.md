# Agents

This is a clickable front-end prototype. `docs/PROJECT.md` is the project passport. Read it before changing the screen.

- Ranks, events, and the product are mocked. Do not add a backend, secrets, or real company names.
- Hosting is Cloudflare Pages at https://keywords.sergushkin.dev. Static export only: build command `npm run build`, output directory `dist`. The old https://denys-keyword-tracker.vercel.app deployment stays up for now. No server code: no `functions/` directory and no `_worker.js`.
- Prefer the CSS and packages already in the repo.
- `npm run typecheck`, `npm test`, `npm run lint`, `npm run build`, and `npm run test:e2e` (accessibility, needs the build) are the checks CI runs. The cost-guard workflow fails a pull request if middleware, a proxy, on-demand rendering, an Edge Open Graph route, or unguarded image optimization appears.
- The owner merges. Open the pull request and stop.

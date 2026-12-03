# Deploy from GitHub to Vercel

Repository: https://github.com/roso1102/ares_interactive_demo

In Vercel, add a new project and import this repository. Use the repository root as the root directory and `main` as the production branch.

The checked-in `vercel.json` already configures:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | Default npm install based on the lockfile |
| Environment variables | None required |

The build regenerates the Wayanad scenario from the included source data, compiles the app and verifies the static output stays below 2 MB. Only `dist` is served. Source map packs, engine attribution, source scripts and the lockfile are included so the project builds without an upstream checkout or external data service.

Do not set the root directory to `public` or `dist`: both source and build scripts must be available at build time. Node.js 24 is recommended, as used for local verification.

The application is entirely static. No database, server functions or credentials are required. Updates pushed to the connected branch can trigger Vercel deployments.

The final comparison uses actual geometric guess matches and modelled ARES detections; see [the current scoring rules](truthful-scoring-update.md) and [tablet layout](landscape-fit-update.md).

Vercel references: [Vite](https://vercel.com/docs/frameworks/frontend/vite) and [build configuration](https://vercel.com/docs/builds/configure-a-build).

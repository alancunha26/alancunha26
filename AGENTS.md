# alancunha.com

Alan's website, resume and GitHub profile. `README.md` is the public profile page, so notes for developers go here.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the site locally |
| `pnpm build` | Checks types and builds to `dist` |
| `pnpm check` | Checks links, languages, titles and previews in `dist`. Run it after `pnpm build` |
| `pnpm pdf` | Prints both resume PDFs to `public`. Run it when a resume changes |
| `pnpm cats` | Rebuilds the cat models from `scripts/cats` |
| `pnpm pictures` | Renders the link previews, icons, poster and README pictures. Run it when the scene changes |
| `pnpm run deploy` | Builds and publishes to Cloudflare. Needs `wrangler login` |

## Where things are

- `src/data/profile.ts` holds every fact about Alan, in English and Portuguese. A missing translation is a type error.
- `src/i18n` holds interface words, page addresses and page titles.
- `src/scene` is the planet. `city.ts` places everything and runs in a worker. `places.ts` and `props.ts` model it. `cats.ts` draws the cats. `ink.ts` holds the shading and the outlines. `journey.ts` holds the camera position for each section.
- A section of the home page names its camera position in `data-shot`.

## Rules

- Nothing private goes in this public repo: no phone number, no photos of the cats or the home.
- Do not use generated images. Every picture comes from the scene.

# jeremyy.dev

My homepage: a retro arcade-style index of small, fun single-page projects.
Built with React, TypeScript and Vite, and deployed to GitHub Pages.

## Run locally

Needs Node 20 or newer (Node 26 LTS recommended).

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## Add a project

Add one line to `projects` in [`src/projects.ts`](src/projects.ts):

```ts
{ title: "Snake", blurb: "Eat, grow, don't bite yourself.", tag: "ARCADE", url: "/snake/" },
```

- `url` can be a path on this site (`"/snake/"`), which opens in the same tab, or a full URL
  (`"https://puzzle.jeremyy.dev"`), which opens in a new tab.
- An empty `url` (`""`) shows a dashed "coming soon" card titled `???`.
- Accent colours and sprites cycle automatically by position.

Social links are in the same file, under `socials`.

## Privacy and terms

`privacy/index.html` and `terms/index.html` are plain pages at `/privacy/` and `/terms/`. Google's
login screen links to them, so keep their addresses the same, and keep the privacy page true to
what the games store.

## Hosting

- This repo is the GitHub Pages **user site**, served at the domain root, so `vite.config.ts`
  uses `base: "/"`. The custom domain is set by `public/CNAME`.
- Small projects live in their own public repos and are served as GitHub Pages **project sites**
  at `jeremyy.dev/<repo-name>/`. Their Vite configs need `base: "/<repo-name>/"`.
- Bigger projects can live on subdomains (e.g. `puzzle.jeremyy.dev`) hosted elsewhere.

## Shared code

[`shared/`](shared/README.md) holds login code that the bigger projects install. It isn't part of the
homepage.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes
`dist/` to GitHub Pages. In the repo's **Settings → Pages**, **Source** must be set to
**GitHub Actions**.

## DNS

`terraform/` holds the DNS records for `jeremyy.dev`, which is on Cloudflare, and the route that
sends `spg.jeremyy.dev` to its Worker ([spg](https://github.com/jeremyyap/spg)). Pushes to `main`
that change it run `.github/workflows/terraform.yml`:

1. The **plan** job shows what would change in the run's summary. Pull requests stop here.
2. The **apply** job waits for approval of the `production` environment, re-plans, checks the plan
   still matches the reviewed one and applies it. It is skipped when there is nothing to change.

The state is in S3, reached with GitHub's OIDC tokens and two AWS roles defined in
[xword-sg](https://github.com/jeremyyap/xword-sg) (`terraform/dns_github.tf`). It needs these
repository settings:

- The `production` environment, with a required reviewer and deployments limited to `main`. Its
  secret `CLOUDFLARE_EDIT_TOKEN` is a Cloudflare token for the `jeremyy.dev` zone with Zone:Read,
  DNS:Edit and Workers Routes:Edit. Keep it in the environment, not the repository, or applies could
  skip the approval.
- Repository secret `CLOUDFLARE_READ_TOKEN`: the same, but with DNS:Read and Workers Routes:Read.
- Repository variable `AWS_ACCOUNT_ID`.

To check a plan on your own machine, copy `.env.example` to `.env`, fill it in and run:

```bash
. ./.env && terraform -chdir=terraform init && terraform -chdir=terraform plan
```

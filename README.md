# Queens — Logic Puzzle PWA

An offline-first, ad-free **Queens** logic puzzle Progressive Web App with endless on-device puzzle generation across **Easy**, **Medium**, and **Hard** difficulties. Built with React, TypeScript, Vite, and Tailwind CSS, styled to match [smandroulaki.github.io](https://smandroulaki.github.io/).

## How to Play

1. Place **exactly one Queen** in every row and every column.
2. Place **exactly one Queen** inside each colored region.
3. Queens **cannot touch** each other—horizontally, vertically, or diagonally.

### Controls

- **Tap / Click:** Cycle a cell through `Empty → X → Queen → Empty`.
- **Drag:** Quickly paint or erase `X` marks across multiple cells in a single swipe.
- **Undo (`Cmd/Ctrl + Z`):** Revert the last tap, swipe, or board clear.
- **Hint:** Highlights a misplaced Queen or `X` mark without spoiling the solution.

## Features

- **Endless On-Device Puzzles:** A background Web Worker continuously generates and verifies unique-solution boards for Easy (`7×7`), Medium (`8×8`), and Hard (`9×9–10×10`), graded by human-style deduction steps.
- **100% Offline & Local:** Active boards, solved counts, streaks, best/average times, and settings are saved automatically on-device—no login or backend required.
- **Installable PWA:** Includes a Web App Manifest, Workbox service worker precaching, and custom PNG/SVG icons for iOS and Android Home Screen installation.
- **Instant Conflict Highlighting:** Violating Queens and conflicting rows/columns/regions highlight immediately.
- **Light & Dark Themes:** System-aware theme switcher with bold ink borders, crisp SVG region outlines, and high-contrast palettes.
- **Consent-Gated Analytics:** Shares the `ga-consent` preference with `smandroulaki.github.io` and only loads Google Tag Manager after user consent.

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build & PWA:** Vite + `vite-plugin-pwa` (Workbox)
- **Styling:** Tailwind CSS v4 + custom theme tokens
- **Icons:** Lucide React + custom generated PWA icons

## Local Development

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start local dev server on http://localhost:3000
npm run dev

# Type-check
npm run lint

# Build production bundle
npm run build

# Regenerate PNG PWA icons in public/icons/
npm run generate:icons
```

### Environment Variables

Optional configuration (see `.env.example`):

- `VITE_BASE_PATH` — Base path for subpath hosting (defaults to `/`; automatically set by GitHub Actions when deploying to a project repo).
- `VITE_GTM_ID` — Google Tag Manager container ID (optional; only loaded when analytics cookies are accepted).

## Deploying to GitHub Pages

The repository includes `.github/workflows/deploy.yml`, which automatically builds and deploys on pushes to `main` or `master`:

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the **Actions** tab).

The workflow automatically sets `VITE_BASE_PATH` to `/<repo-name>/` for project repositories so it won't interfere with an existing `<username>.github.io` portfolio site.

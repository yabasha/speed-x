# Contributing to @yabasha/speed-x

Thanks for your interest in contributing! This project is a TypeScript CLI that measures internet speed using public LibreSpeed servers.

## Prerequisites
- Node.js >= 18.18
- npm (preferred for this repo)
- Git and the GitHub CLI (`gh`) for repository operations

## Getting started
```bash
# Clone your fork (recommended) or the main repo
# Using gh (recommended)
gh repo fork yabasha/speed-x --clone
cd speed-x

# Install dependencies
npm i
```

## Common tasks
```bash
# Build (outputs to dist/)
npm run build

# Dev (watch + re-run help after build)
npm run dev

# Lint and format
npm run lint
npm run format

# Tests (Vitest)
npm test
npm run test:watch
```

## Running the CLI locally
```bash
# After build
node dist/cli.cjs --help
node dist/cli.cjs --regions apac --per-region 1 --timeout-ms 15000

# JSON/CSV output
node dist/cli.cjs --json
node dist/cli.cjs --csv > result.csv
```

## Submitting changes
1. Create a new branch for your work.
2. Make your changes and ensure CI passes locally (lint, typecheck, test, build).
3. Create a Changeset to document the change (versioning and changelog):
   ```bash
   npx changeset
   ```
   Follow the prompt to select the package and change type.
4. Commit and push your branch.
5. Open a pull request (using `gh pr create` or GitHub UI).

## Releases
- This repository uses Changesets for versioning and GitHub Actions for publishing.
- On merges to main with changesets present, the release workflow will open a Release PR.
- Merging that Release PR will publish to npm (requires the `NPM_TOKEN` secret in the repo settings).

## Notes for contributors
- Keep dependencies minimal and prefer the latest versions that are compatible with Node >= 18.18.
- Avoid hard-coding server endpoints. Prefer dynamic config discovery (`?config=1`) when possible.
- Be mindful of WebCrypto `getRandomValues` 64 KiB limits when constructing payloads.
- Use the GitHub CLI (`gh`) for repository operations when possible.

## Code of Conduct
Be respectful and constructive. The maintainers reserve the right to moderate discussions and contributions that don’t align with a welcoming community.

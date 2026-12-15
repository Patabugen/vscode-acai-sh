# Agent Instructions for acai-sh

## Project Overview

An unofficial VS Code extension for acai.sh. It makes ACID references in code clickable and shows inline information about them. acai product slug: `vscode-acai`.

# Common Commands

- Node: `npm`
- Tests: `npm test` (runs lint first, then the extension tests in a VS Code test instance via `vscode-test`)
- Lint: `npm run lint`
- Run the extension: press F5 in VS Code ("Run Extension" launch config)
- Spec format check: `ACAI_API_TOKEN= ACAI_API_BASE_URL=http://127.0.0.1:9 node_modules/.bin/acai push --all --json`

# Core Rules

- Plain JavaScript (CommonJS, `require`), no build step. `main` is `./extension.js`.
- Types come from JSDoc, checked by `jsconfig.json` (`checkJs: true`). Add JSDoc types rather than converting to TypeScript.
- Tests use Mocha's TDD interface (`suite` / `test`) and live in `test/**/*.test.js`.
- New features need an acai spec first. Load `/app-acai` before writing or changing one.
- Load `/app-vscode` before working with the VS Code API to access documentation.

# Terminology

See the [glossary](glossary.md) for acai terms such as ACID, spec and requirement. Consult it when a domain term is unclear.

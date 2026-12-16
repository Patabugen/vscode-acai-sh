---
name: app-vscode
description: "Points to this project's local VS Code extension docs and `vscode` API types. Use whenever you write, change, review or plan code that touches the VS Code API: `require('vscode')`, `contributes` or `activationEvents` in `package.json`, commands, providers, decorations, webviews, settings, the test runner or packaging (`.vscodeignore`). Skip for acai specs, which `app-acai` covers."
---

# VS Code extension work

## Step 0: Check the docs are there (MANDATORY — DO THIS FIRST)

```bash
test -f .reference/vscode-docs/api/index.md && echo ok || echo missing
```

If it prints `missing`, stop. Don't touch VS Code code or fall back on memory or the web. Tell the user:

> The VS Code docs submodule is missing. Run `git submodule update --init --recursive`, then ask me again.

## Where to look

Search these files rather than trusting memory. This repo pins a VS Code version.

- **API signatures:** `node_modules/@types/vscode/index.d.ts`. It matches `engines.vscode`. The docs repo has no `vscode-api.md`.
- **How-to guides:** `.reference/vscode-docs/api/extension-guides/` and `api/extension-capabilities/`.
- **`package.json` fields, `when` clauses, built-in commands:** `api/references/`.
- **UI rules:** `api/ux-guidelines/`.
- **Testing and publishing:** `api/working-with-extensions/`.

**Do**

- Find the right file with `grep` or `rg`, then read only that file.
- Check that an API is in `index.d.ts` before you use it. If it isn't, tell the user. Don't raise `engines.vscode` yourself.

**Don't**

- Edit anything in `.reference/`.
- Update the submodule unless the user asks.
- Use proposed APIs (`enabledApiProposals`).

## Packaging

`.vscodeignore` is an allow-list: only files it adds back with `!path` get packaged.

**Do**

- Add a `!path` line for each new runtime file outside `src/`.
- Check the package with `npx @vscode/vsce ls`.

**Don't**

- Add `files` to `package.json`. `vsce` then drops `yaml` and the extension won't start.

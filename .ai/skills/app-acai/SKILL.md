---
name: app-acai
description: "Records this project's rules for acai specs (`*.feature.yaml`): the product, domain areas and when a spec is needed. Use when writing, editing or reviewing a spec, or planning work that needs one, including \"update the spec\". Skip for the feature.yaml format, which `/acai` teaches."
---

# acai-sh acai specs

## Step 0: Verify Dependencies (MANDATORY — DO THIS FIRST)

- Load the `acai` skill with this one. If it isn't in your list of available skills, stop and tell the user to install it.

## Scope

- `/acai` teaches the format, ACIDs and the spec-first process.
- The general spec rules live in `references/acai-conventions.md`, and the full file format in `references/acai-feature-yaml.md`. Where `acai-conventions.md` and this file disagree, this file wins.
- Suggest the user adds a rule here when they correct a spec in a way the next person could not work out alone.

**Do**

- Before writing, editing or reviewing a spec, read `references/acai-conventions.md`.

**Don't**

- Use the acai server, except for the format check in `acai-conventions.md`, which sends nothing.

## Specs in this project

- Product: every spec's `feature:` block uses `product: vscode-acai`.
- Domain areas: `editor/` for everything the user sees in the editor, such as ACID links and hovers. Ask the user before adding a new folder.
- Specs are required for new features. Small fixes to existing behaviour don't need one.

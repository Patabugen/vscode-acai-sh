# acai spec conventions

These rules apply to every acai spec (`*.feature.yaml`) in this project. `app-acai`'s `SKILL.md` adds project facts on top, and wins where the two disagree.

- Always load `/acai` with these rules. `/acai` teaches the format, ACIDs and the spec-first process. Where the two
  disagree, these rules win.

## What a spec is for

- A spec says what the app does, not how it does it. Someone could rewrite the code from scratch and still meet
  every requirement.
- Components hold behaviour that a user or API caller can see.
- Constraints hold rules for the whole feature, such as atomicity, security or time zones. They also hold the few
  build decisions that must not change.
- A core spec holds behaviour that a family of specs shares. Each spec in the family stays thin and hands the rest
  to the core.

## Process

- **Never change a spec without the user's approval, not even a typo fix. This is the most important rule in
  this file.**
- The spec records what the client wants, which you can't work out for yourself. If the code and the spec
  disagree, the spec is right until the user says otherwise.
- Every requirement comes from the user, the client spec or a decision the user made. If anything is unclear, ask:
  don't guess or fill a gap with a default.

1. For a new spec, run the `grilling` skill on the feature first. It tests the scope and the edge cases before
   anything lands in YAML. If the `grilling` skill isn't in your list of available skills, stop and
   tell the user to install it. Skip this step for small edits and
   tidy-ups.
2. Draft the spec, or the change to it, before any code. Show it to the user in chat.
3. Write it to the file only once the user approves it. Don't start building until then.
4. Build. If the build shows the spec is wrong, stop, suggest a change to the spec, and get approval again.

## Files

- Put specs in `features/<domain-area>/<feature-name>.feature.yaml`, grouped by area of the business, such as
  `billing/` or `integrations/`. This replaces the `/features/<product>/` layout in `/acai`.
- Match the file name and `feature.name` exactly.
- Name related specs family first, so they sort together: `integration-core`, `integration-<vendor>`.
- Give every spec the full `feature:` block: `name`, `product` (set in `app-acai`) and `description`.
- Indent with 4 spaces.
- The full file format is in `references/acai-feature-yaml.md`. Read it when the format check fails, or when unsure
  whether a key or ID is valid.

## The feature description

**Do**

- Keep it to 1 to 3 lines. Say what the spec covers.
- In a thin spec, end with exactly `Builds on \`<core-spec>\`: anything not stated here follows it.` This line
  is the thin spec's catch-all, so don't drop it when tidying.
- Add client refs such as `[FR-001]` here when they apply to the whole spec.

**Don't**

- List what the components already say. The list goes stale.
- List what the spec inherits. Each component that adds to the core already says so in its `description`.

```yaml
description: |
    Which Users can open a Report, and when.
```

## Requirements

- When in doubt, write less: most of these rules exist because someone had to cut a spec back later.

**Do**

- Write each requirement as a statement of fact.
- Write each requirement as one outcome that a test could check, in one or two sentences, in the present tense.
- Use the terms in the project glossary (`.ai/guidelines/glossary.md`) with their exact casing.
- State the edges the client has decided: defaults, sort order, whether ranges are inclusive, whether options
  combine, and what is refused and with what result.
- State a gap when it is on purpose: "This endpoint has no filters. Any filter is refused."
- Add client refs inline where a requirement comes from the client's spec: `... [FR-001]`.
- Define a word that could be read two ways in the component description, where it is used:
  `'"Member" = an Approved User.'`
- Point to a sibling spec instead of copying it: "The `attributes` object is identical to
  `<sibling-spec>.ATTRIBUTES.1`." Add a note where the two differ on purpose.
- Use sub-requirements such as `1-1` to refine a single rule.
- Spec only what the current PR builds. For later work, leave a component with a description that names the
  client ref and `requirements: {}`.
- In the text, use the implementation's names for pages and UI parts, such as List page, relation manager or
  ternary filter. They softly link the spec to the code: "The resource's List page", not "The resource's Browse
  page".
- Keep component keys short: `ATTRIBUTES` and `FILTERS`, not `ENDPOINT_ATTRIBUTES`. The ACID already names the
  feature.

**Don't**

- Name classes, methods, observers or queued jobs in a requirement.
- Spec what any sensible build would do anyway, such as a 401 for a missing token. Ask yourself: would a developer
  who has never met the client get this wrong? If not, leave it out. If you're unsure, ask the user.

```yaml
# Don't
1: The `EnsureUserIsApproved` middleware redirects a User when `approved` is false.

# Do
1: A User who isn't Approved can't open a Report.
1-note: Reports are member-gated content.
```

## Notes

- A note (`2-note:`) holds anything that isn't the requirement itself.

**Do** use a note for:

- The reason: "Reports are member-gated content."
- A pointer to code someone will need, such as a file path, command signature or build output.
- A source, or a departure from it: "The client spec says 403. We return 404 because …"
- A choice the user made where the client spec is silent: "The client spec does not set an order."
- An open question: "Does a User need to be Approved to see a Report's title, or only to read it?"
- A known gap, flagged clearly: "FLAG: not yet enforced."

**Don't**

- Use a note to add behaviour. If a test needs it, it belongs in the requirement.

## Constraints

**Do**

- Reuse these section names so specs read the same across the repo:
    - `IMPLEMENTATION` for tools and packages, with exactly
      `description: Decisions made on how these features are implemented`.
    - A name for the rule itself, such as `ATOMICITY`, `IMMUTABILITY`, `RELIABILITY`, `SECURITY` or `FORMATS`.

**Don't**

- Repeat a component requirement in a constraint. The two copies will drift apart.

## Core and thin specs

- Move behaviour that a family of specs shares into a core spec, such as `integration-core`.
- Let the core spec own the shared rules, such as sign-in, the response shape, conflict handling and retries.
- Never restate a core rule in a thin spec, even in part.
- Leave out any core component the thin spec takes unchanged.
- When a thin spec's component adds to a core component, start its `description` with exactly
  `Adds to \`<core-spec>.<COMPONENT>\`.` Never put this in a requirement.
- Give that component requirements only for what it adds, or where it departs from the core. End a departure
  with exactly `Overrides \`<core-spec>.<COMPONENT>.<n>\`.`
- Use these exact phrases so a grep finds every link, such as `grep -rn "Adds to \`resource-core" features`.
- When adding a spec next to an existing one, copy the sibling's components and wording. Two connectors should read
  the same apart from what differs, so the gaps are easy to spot.
- Copy a sibling's shape, then apply these rules. Older specs can carry old wording or broken YAML.

```yaml
feature:
    name: <thin-spec>
    product: <product>
    description: |
        What this spec covers. Builds on `<core-spec>`: anything not stated here follows it.

components:
    FILTERS:
        description: Adds to `<core-spec>.FILTERS`.
        requirements:
            1: Roles is a multi-select filter. It shows Users with any of the chosen roles.

    GLOBAL_SEARCH:
        requirements:
            1: Users don't appear in global search. Overrides `<core-spec>.GLOBAL_SEARCH.1`.
```

## Changing a spec

These rules apply once the user has approved the change.

**Do**

- Check whether code, tests or other specs refer to the requirement's ACID:

```bash
grep -rnF --exclude-dir={vendor,node_modules,.git} "profile-review.TRIGGER.3" .
```

- Then change it in this order:
    1. Nothing refers to it: delete or renumber it.
    2. Something refers to it: ask the user if the feature has been deployed. If not, renumber it and update every reference.
    3. The feature has been deployed: deprecate it. Switch it to object form, then add the new requirement:

```yaml
3:
  requirement: The old wording
  deprecated: true
  replaced_by: [profile-review.TRIGGER.7]
```

- Leave gaps in the numbering. `1`, `3`, `6` is normal.

**Don't**

- Paste meeting notes or client documents into a spec as `#` comments. Put them in the ticket or a document.

## Before you finish

- Use map keys for requirements: `1:`, not `1.`. A `1.` makes a list and breaks the acai tools.
- Quote any value that contains a colon.
- Keep every component indented the same as its siblings.
- Run the format check. It runs `acai push` with an empty token and an unreachable server, so it checks every
  spec and can't send anything, even when a token is set in the shell or `.env`:

```bash
ACAI_API_TOKEN= ACAI_API_BASE_URL=http://127.0.0.1:9 node_modules/.bin/acai push --all --json
```

- "Missing API bearer token configuration." means every spec passed - this is a success.

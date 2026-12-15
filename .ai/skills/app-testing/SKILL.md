---
name: app-testing
description: "Records this project's test priorities: high-risk areas, must-test combinations and reference tests. Use when writing or planning tests here."
---

# acai-sh Testing

- This skill holds only what is specific to this project: where the risk is, which combinations matter and which tests to copy.
- Tests use Mocha's TDD interface (`suite` / `test`) and live in `test/**/*.test.js`.

## Conventions

**Do**

- Write one plain named `test()` per behaviour.
- Order tests happy path first, then edge cases, then error handling, each group under a `// Happy path`, `// Edge cases` or `// Error handling` comment.
- Put each input in a named variable (`const versionNumber = 'v1.2.3';`), call the real function, then assert on what it returns.
- Write each input in full inside its test, even when it repeats another test.
- Start an inline YAML spec straight after the backtick at column 0, so `feature:` is line 0.
- Add a failure message where a bare failure wouldn't explain itself, such as an empty-array check.
- Open every test and source file with a short comment saying why it exists, not how it works.
- End that comment with an `@see` to its partner: in a test file, the function's name, or the source file's path from the repo root when the test drives it through VS Code; in a source file, the test file's path from the repo root.
- Name fixture specs that must not be read as real `.yaml`, not `.feature.yaml`.

**Don't**

- Don't use tables of cases or `forEach` loops to generate tests.

## Testing priorities

- {TODO} — one bullet per high-risk area, most important first.

**Do**

- Add one bullet per new high-risk area as the extension grows, not one per feature. Ask the user before adding.

## Reference tests

- Text matching: `test/reference-finder.test.js`. Each test names its input, then checks what is and isn't found, with a message on every empty result.
- Spec parsing: `test/spec-parser.test.js`. Each test writes its own small YAML spec inline and checks one part of the result, including line numbers.

**Do**

- Model a new test on the closest reference test here.

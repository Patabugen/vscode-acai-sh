# acai-sh Glossary

A map of the acai terms this extension works with. Use these exact terms in code, tests and copy. Where this file and the code disagree, flag it to the user for clarification and correction.

## The big picture

A **spec** (`<name>.feature.yaml`) describes one **feature** of a **product**. It holds **components** and **constraints**, each a list of numbered **requirements**. Every requirement has an **ACID**, such as `my-feature.COMPONENT.1-1`. Code, tests and other specs cite ACIDs in comments. This extension finds those ACIDs in the editor, makes them clickable and shows the requirement they point to.

2 pairs are easy to confuse:

- **Component vs constraint** — a component holds behaviour a user can see; a constraint holds a rule for the whole feature, such as security or atomicity.
- **Product vs implementation** — a product groups features; an implementation is one copy of the product's code on the acai.sh server, such as one per branch.

## General terms

- **Spec** — a `*.feature.yaml` file. The source of truth for what a feature does.
- **Feature** — the unit a spec describes, named in its `feature.name`.
- **Product** — the group a feature belongs to, named in `feature.product`. This repo's is `vscode-acai`.
- **Component** — a group of related requirements in a spec, keyed in upper case, such as `FILTERS`.
- **Constraint** — a feature-wide rule, keyed in upper case, such as `SECURITY`.
- **Requirement** — one numbered, testable statement inside a component or constraint.
- **Sub-requirement** — a refinement of a requirement, numbered like `1-1`.
- **Note** — extra context next to a requirement, keyed like `1-note`. Not a requirement.
- **Implementation** — one copy of a product's code tracked on the acai.sh server, usually one per git branch.

## Abbreviations

- **ACID** — acceptance criteria ID, the stable reference to one requirement: `<feature>.<COMPONENT>.<n>`.

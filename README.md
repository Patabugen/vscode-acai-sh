# acai.sh for VS Code

This extension adds support for the Acai.sh way of working to VS Code.

Currently it just makes ACID references clickable, so they take you to the yaml file.

I'd also like to expand it to support more things - I'll see how things go, let me know if you have any requests!

This is an unofficial extension. It is not made by or affiliated with [acai.sh](https://acai.sh).

## What it does

[acai.sh](https://acai.sh) specs (`*.feature.yaml` files) give every requirement an ID called an ACID, such as `my-feature.COMPONENT.1-1`. Code, tests and other specs cite these ACIDs in comments. This extension finds them and links them back to their specs.

### Clickable ACID references
ACID references in your codebase become clickable (Ctrl/Cmd + Click) to take you to the feature file.

<p align="center">
  <a href="images/screenshots/clickable-references.png"><img src="images/screenshots/clickable-references.png" alt="A clickable ACID reference in the editor" height="192"></a>
</p>

Invalid references are highlighted as errors:

<p align="center">
  <a href="images/screenshots/invalid-reference.png"><img src="images/screenshots/invalid-reference.png" alt="An invalid ACID reference highlighted as an error" height="200"></a>
</p>

### Spec Validation
Adds inline validation to `feature.yaml` files:

<p align="center">
  <a href="images/screenshots/spec-validation.png"><img src="images/screenshots/spec-validation.png" alt="Inline validation errors in a feature.yaml file" height="200"></a>
</p>

## Requirements

- VS Code 1.150 or later.
- A workspace with at least one `*.feature.yaml` spec.
- Optional: Red Hat's [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml), to enable `feature.yaml` validation.

## Installation

Search for **acai.sh** in the Extensions view (Cmd/Ctrl+Shift+X) and select **Install**.

## Usage
Works out the box, there are no settings or setup steps.

After installing the extension find an ACID reference and try cmd/ctrl + clicking on it.

For `feature.yaml` syntax validation make sure Red Hat's [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml) is installed.

## Known issues

- `deprecated: true` on a whole component or constraint is ignored. Only `deprecated` on a single requirement marks it as deprecated.

## Release notes

See [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE)

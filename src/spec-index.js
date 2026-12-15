/**
 * Keeps track of every spec in the workspace - loads all the feature.yaml files, parses them
 * and builds an index of which ACID references they contain.
 *
 * @see test/spec-index.test.js
 */

const vscode = require('vscode');
const { parseSpec } = require('./spec-parser');

/**
 * @typedef {import('./spec-parser').ParsedSpec} ParsedSpec
 * @typedef {import('./reference-finder').Reference} Reference
 * @typedef {{ uri: vscode.Uri, line: number, deprecated: boolean }} Target
 */

class SpecIndex {
    /**
     * Each spec that parsed, keyed by its URI as a string.
     *
     * @type {Map<string, { uri: vscode.Uri, spec: ParsedSpec }>}
     */
    #specs = new Map();

    /**
     * Finds and parses every spec in the workspace again.
     */
    async reload() {
        // acid-links.SPECS.1
        const uris = await vscode.workspace.findFiles('**/*.feature.yaml', '**/node_modules/**');

        /** @type {Map<string, { uri: vscode.Uri, spec: ParsedSpec }>} */
        const specs = new Map();

        for (const uri of uris) {
            const key = uri.toString();

            try {
                const text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));

                specs.set(key, { uri, spec: parseSpec(text) });
            } catch {
                // Keep the last version that parsed, so refs don't all turn into warnings while a typo
                // is fixed (acid-links.SPECS.3).
                const previous = this.#specs.get(key);

                if (previous) {
                    specs.set(key, previous);
                }
            }
        }

        this.#specs = specs;
    }

    /**
     * Returns every place a ref points at: one target per spec with that feature name that has the
     * component or constraint and, for an ACID, the requirement (acid-links.REFERENCES.2,
     * acid-links.REFERENCES.3).
     *
     * @param {Reference} ref
     * @returns {Target[]}
     */
    resolve(ref) {
        /** @type {Target[]} */
        const targets = [];

        for (const { uri, spec } of this.#specs.values()) {
            const group = spec.featureName === ref.featureName ? spec.groups[ref.groupKey] : undefined;

            if (!group) {
                continue;
            }

            // A partial ref points at the component or constraint itself.
            if (ref.requirementId === undefined) {
                targets.push({ uri, line: group.line, deprecated: false });
                continue;
            }

            const requirement = group.requirements[ref.requirementId];

            if (requirement) {
                targets.push({ uri, line: requirement.line, deprecated: requirement.deprecated });
            }
        }

        return targets;
    }
}

module.exports = { SpecIndex };

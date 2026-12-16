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

    #onDidChange = new vscode.EventEmitter();

    /**
     * Whether the last reload found at least one spec that parsed.
     */
    get hasSpecs() {
        return this.#specs.size > 0;
    }

    /**
     * Fires after every reload, so anything showing refs can refresh.
     *
     * @type {vscode.Event<void>}
     */
    onDidChange = this.#onDidChange.event;

    /**
     * Each reload waits for the one before it, so an older reload can't finish last and put back
     * specs that have since changed.
     */
    #queue = Promise.resolve();

    /**
     * The reload waiting in the queue that hasn't started yet, if there is one.
     *
     * @type {Promise<void> | undefined}
     */
    #waiting;

    /**
     * Finds and parses every spec in the workspace again.
     *
     * Calls made before a queued reload starts share it, since it will see their changes too. This
     * turns a burst of file events, such as a branch switch, into one or two reloads.
     *
     * @returns {Promise<void>}
     */
    reload() {
        if (this.#waiting) {
            return this.#waiting;
        }

        const run = this.#queue.then(() => {
            this.#waiting = undefined;

            return this.#load();
        });

        this.#waiting = run;

        // A failed reload mustn't stop the ones queued after it.
        this.#queue = run.catch(() => {});

        return run;
    }

    /**
     * Reloads whenever a spec is created, saved or deleted, a folder is created or deleted, or a
     * workspace folder is added or removed (acid-links.SPECS.2). Dispose the result to stop.
     *
     * @returns {vscode.Disposable}
     */
    watch() {
        const reload = () => this.reload();
        const watcher = vscode.workspace.createFileSystemWatcher('**/*.feature.yaml');

        // Deleting or moving a folder may report only the folder, not the specs inside it.
        const folderWatcher = vscode.workspace.createFileSystemWatcher('**', false, true, false);

        return vscode.Disposable.from(
            watcher,
            watcher.onDidCreate(reload),
            watcher.onDidChange(reload),
            watcher.onDidDelete(reload),
            folderWatcher,
            folderWatcher.onDidCreate((uri) => this.#reloadIfFolder(uri)),
            folderWatcher.onDidDelete((uri) => this.#reloadIfHoldsSpec(uri)),
            vscode.workspace.onDidChangeWorkspaceFolders(reload),
        );
    }

    /**
     * Reloads if `uri` is a folder, since it may hold specs.
     *
     * @param {vscode.Uri} uri
     */
    async #reloadIfFolder(uri) {
        try {
            const { type } = await vscode.workspace.fs.stat(uri);

            if (type & vscode.FileType.Directory) {
                await this.reload();
            }
        } catch {
            // It was deleted again straight away, or the reload failed. The next event retries.
        }
    }

    /**
     * Reloads if a known spec was inside the deleted folder `uri`.
     *
     * @param {vscode.Uri} uri
     */
    #reloadIfHoldsSpec(uri) {
        const prefix = `${uri.toString()}/`;

        if ([...this.#specs.keys()].some((key) => key.startsWith(prefix))) {
            this.reload();
        }
    }

    async #load() {
        // acid-links.SPECS.1
        const uris = await vscode.workspace.findFiles('**/*.feature.yaml', '**/node_modules/**');

        /** @type {Map<string, { uri: vscode.Uri, spec: ParsedSpec }>} */
        const specs = new Map();

        for (const uri of uris) {
            const key = uri.toString();

            let text;

            try {
                text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
            } catch {
                // The file was deleted after it was found, so it's no longer a spec.
                continue;
            }

            try {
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
        this.#onDidChange.fire();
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

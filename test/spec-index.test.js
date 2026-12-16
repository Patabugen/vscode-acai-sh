/**
 * Makes sure refs are matched to the right specs on disk (load the feature files and keep an
 * index of what's in them)
 *
 * @see SpecIndex
 */

const assert = require('assert');
const vscode = require('vscode');
const { SpecIndex } = require('../src/spec-index');
const { findReferences } = require('../src/reference-finder');
const { emptyWorkspace, waitFor, writeFile } = require('./helpers');

suite('SpecIndex', () => {
    /**
     * Watchers started by a test, stopped after it.
     *
     * @type {vscode.Disposable[]}
     */
    const watchers = [];

    // Stop watching and empty the workspace after each test, so no test sees another test's specs.
    teardown(async () => {
        watchers.splice(0).forEach((watcher) => watcher.dispose());
        await emptyWorkspace();
    });

    // Happy path

    test('acid-links.SPECS.1: finds a spec anywhere in the workspace', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const specUri = await writeFile('packages/app/features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.strictEqual(targets.length, 1, 'The spec should have been found');
        assert.strictEqual(targets[0].uri.toString(), specUri.toString());
    });

    test('acid-links.REFERENCES.2: resolves an ACID to its requirement line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const [target] = index.resolve(ref);

        assert.strictEqual(target.line, 5);
        assert.strictEqual(target.deprecated, false);
    });

    test('acid-links.REFERENCES.2: resolves an ACID to its sub-requirement line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First
            1-1: Sub`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1-1');
        const index = new SpecIndex();

        await index.reload();
        const [target] = index.resolve(ref);

        assert.strictEqual(target.line, 6);
    });

    test('acid-links.REFERENCES.3: resolves a partial ref to its component line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS');
        const index = new SpecIndex();

        await index.reload();
        const [target] = index.resolve(ref);

        assert.strictEqual(target.line, 3);
    });

    test('acid-links.REFERENCES.3: resolves a partial ref to its constraint line', async () => {
        const yaml = `feature:
    name: my-feature
constraints:
    RULES:
        requirements:
            1: Rule`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.RULES');
        const index = new SpecIndex();

        await index.reload();
        const [target] = index.resolve(ref);

        assert.strictEqual(target.line, 3);
    });

    test('acid-links.SPECS.2: picks up a spec when it is created', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();
        await index.reload();
        watchers.push(index.watch());

        await writeFile('features/my-feature.feature.yaml', yaml);

        await waitFor(() => index.resolve(ref).length === 1, 'The new spec was never picked up');
    });

    test('acid-links.SPECS.2: picks up a spec when it is saved', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const savedYaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            2: Second`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [removedRef] = findReferences('my-feature.ITEMS.1');
        const [addedRef] = findReferences('my-feature.ITEMS.2');
        const index = new SpecIndex();
        await index.reload();
        watchers.push(index.watch());

        await writeFile('features/my-feature.feature.yaml', savedYaml);

        await waitFor(() => index.resolve(addedRef).length === 1, 'The saved spec was never picked up');
        assert.deepStrictEqual(index.resolve(removedRef), [], 'ITEMS.1 was removed from the spec');
    });

    test('acid-links.SPECS.2: drops a spec when it is deleted', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const specUri = await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();
        await index.reload();
        watchers.push(index.watch());

        await vscode.workspace.fs.delete(specUri);

        await waitFor(() => index.resolve(ref).length === 0, 'The deleted spec was never dropped');
    });

    test('acid-links.REFERENCES.4: tells listeners when specs have reloaded', async () => {
        const index = new SpecIndex();
        let reloaded = false;
        index.onDidChange(() => {
            reloaded = true;
        });

        await index.reload();

        assert.strictEqual(reloaded, true, 'Highlights rely on this to refresh after a reload');
    });

    // Edge cases

    test('acid-links.REFERENCES.2: resolves an ACID to a deprecated requirement', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1:
                requirement: Old
                deprecated: true`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const [target] = index.resolve(ref);

        assert.strictEqual(target.line, 5);
        assert.strictEqual(target.deprecated, true);
    });

    test('acid-links.NAVIGATION.3: resolves to every spec with the feature name', async () => {
        const yaml = `feature:
    name: shared-name
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/shared-name.feature.yaml', yaml);
        await writeFile('other/shared-name.feature.yaml', yaml);
        const [ref] = findReferences('shared-name.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.strictEqual(targets.length, 2, 'Both specs named shared-name should match');
    });

    test('acid-links.SPECS.1: skips specs inside a node_modules folder', async () => {
        const yaml = `feature:
    name: hidden-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('node_modules/some-package/hidden-feature.feature.yaml', yaml);
        const [ref] = findReferences('hidden-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.deepStrictEqual(targets, [], 'A spec inside node_modules should be skipped');
    });

    test('acid-links.SPECS.2: follows specs when their folder is renamed', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const oldSpecUri = await writeFile('features/editor/my-feature.feature.yaml', yaml);
        const oldFolderUri = vscode.Uri.joinPath(oldSpecUri, '..');
        const newFolderUri = vscode.Uri.joinPath(oldSpecUri, '..', '..', 'ui');
        const newSpecUri = vscode.Uri.joinPath(newFolderUri, 'my-feature.feature.yaml');
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();
        await index.reload();
        watchers.push(index.watch());

        await vscode.workspace.fs.rename(oldFolderUri, newFolderUri);

        await waitFor(() => {
            const targets = index.resolve(ref);

            return targets.length === 1 && targets[0].uri.toString() === newSpecUri.toString();
        }, 'The renamed folder was never picked up in place of the old one');
    });

    test('acid-links.SPECS.2: drops specs when their folder is deleted', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const specUri = await writeFile('features/editor/my-feature.feature.yaml', yaml);
        const folderUri = vscode.Uri.joinPath(specUri, '..');
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();
        await index.reload();
        let reloaded = false;
        index.onDidChange(() => {
            reloaded = true;
        });
        watchers.push(index.watch());
        // The folder watcher takes a moment to start, so wait until it reports a new folder.
        await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(folderUri, '..', '..', 'ready'));
        await waitFor(() => reloaded, 'The folder watcher never started');

        await vscode.workspace.fs.delete(folderUri, { recursive: true });

        await waitFor(() => index.resolve(ref).length === 0, 'The deleted folder\'s spec was never dropped');
    });

    test('acid-links.SPECS.2: shares one reload between calls made before it starts', async () => {
        const index = new SpecIndex();

        const firstReload = index.reload();
        const secondReload = index.reload();

        assert.strictEqual(firstReload, secondReload, 'A burst of changes should share one reload');
        await firstReload;
    });

    // Error handling

    test('acid-links.REFERENCES.2: does not resolve an ACID whose requirement is missing', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.99');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.deepStrictEqual(targets, [], 'ITEMS has no requirement 99');
    });

    test('acid-links.REFERENCES.2: does not resolve an ACID whose feature has no spec', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('missing-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.deepStrictEqual(targets, [], 'No spec is named missing-feature');
    });

    test('acid-links.REFERENCES.3: does not resolve a partial ref whose component is missing', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.NOPE');
        const index = new SpecIndex();

        await index.reload();
        const targets = index.resolve(ref);

        assert.deepStrictEqual(targets, [], 'my-feature has no NOPE component');
    });

    test('acid-links.SPECS.3: keeps the last version that parsed when a spec breaks', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const brokenYaml = `feature:
    name: my-feature
components:
    ITEMS: [`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const [ref] = findReferences('my-feature.ITEMS.1');
        const index = new SpecIndex();

        await index.reload();
        await writeFile('features/my-feature.feature.yaml', brokenYaml);
        await index.reload();
        const targets = index.resolve(ref);

        assert.strictEqual(targets.length, 1, 'The last version that parsed should still be in use');
    });
});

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

// The folder the test copy of VS Code opens. Each test writes the specs it needs into it.
const workspaceUri = vscode.workspace.workspaceFolders[0].uri;

/**
 * Writes a file into the test workspace and returns its URI.
 *
 * @param {string} relativePath
 * @param {string} text
 */
async function writeFile(relativePath, text) {
    const uri = vscode.Uri.joinPath(workspaceUri, relativePath);

    await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(text));

    return uri;
}

suite('SpecIndex', () => {
    // Empty the workspace after each test, so no test sees another test's specs.
    teardown(async () => {
        for (const [name] of await vscode.workspace.fs.readDirectory(workspaceUri)) {
            if (name !== '.gitignore') {
                await vscode.workspace.fs.delete(vscode.Uri.joinPath(workspaceUri, name), { recursive: true });
            }
        }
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

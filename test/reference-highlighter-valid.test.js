/**
 * Makes sure only refs that point at a real spec are highlighted. If this is wrong, ordinary code
 * like `os.EOL` lights up, or real ACIDs look like plain text.
 *
 * VS Code can't read decorations back from an editor, so these tests check the ranges the
 * highlighter is given.
 *
 * @see resolvedRanges
 */

const assert = require('assert');
const vscode = require('vscode');
const { SpecIndex } = require('../src/spec-index');
const { resolvedRanges } = require('../src/reference-highlighter-valid');
const { emptyWorkspace, writeFile } = require('./helpers');

suite('resolvedRanges', () => {
    // Empty the workspace after each test, so no test sees another test's specs.
    teardown(async () => {
        await emptyWorkspace();
    });

    // Happy path

    test('acid-links.REFERENCES.4: highlights a resolved ACID', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS.1' });

        const [range] = resolvedRanges(index, document);

        assert.strictEqual(document.getText(range), 'my-feature.ITEMS.1');
    });

    test('acid-links.REFERENCES.4: highlights a resolved partial ref', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'See my-feature.ITEMS' });

        const [range] = resolvedRanges(index, document);

        assert.strictEqual(document.getText(range), 'my-feature.ITEMS');
    });

    // Edge cases

    test('acid-links.REFERENCES.4: highlights a deprecated ACID', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1:
                requirement: Old
                deprecated: true`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS.1' });

        const [range] = resolvedRanges(index, document);

        assert.strictEqual(document.getText(range), 'my-feature.ITEMS.1');
    });

    test('acid-links.REFERENCES.4: highlights a ref on a later line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'First line\n// See my-feature.ITEMS.1' });

        const [range] = resolvedRanges(index, document);

        assert.strictEqual(range.start.line, 1);
        assert.strictEqual(document.getText(range), 'my-feature.ITEMS.1');
    });

    // Error handling

    test('acid-links.REFERENCES.4: does not highlight an ACID that does not resolve', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS.99' });

        const ranges = resolvedRanges(index, document);

        assert.deepStrictEqual(ranges, [], 'ITEMS has no requirement 99');
    });

    test('acid-links.REFERENCES.3-1: does not highlight a partial ref that does not resolve', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'See my-feature.NOPE' });

        const ranges = resolvedRanges(index, document);

        assert.deepStrictEqual(ranges, [], 'my-feature has no NOPE component');
    });

    test('acid-links.REFERENCES.3-1: does not highlight code that looks like a partial ref', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'const eol = os.EOL;' });

        const ranges = resolvedRanges(index, document);

        assert.deepStrictEqual(ranges, [], 'os.EOL is code, not a ref');
    });

    test('acid-links.REFERENCES.3-1: does not highlight the README examples', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({
            content: 'such as `my-feature.COMPONENT.1-1` or `my-feature.COMPONENT`',
        });

        const ranges = resolvedRanges(index, document);

        assert.deepStrictEqual(ranges, [], 'my-feature has no COMPONENT, so neither example resolves');
    });
});

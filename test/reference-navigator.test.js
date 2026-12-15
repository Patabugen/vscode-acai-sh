/**
 * Makes sure Cmd/Ctrl+click, F12 and Peek on a ref open the right spec at the right line, through
 * the running extension.
 *
 * @see src/reference-navigator.js
 */

const assert = require('assert');
const vscode = require('vscode');
const { activateExtension, emptyWorkspace, waitFor, writeFile } = require('./helpers');

/**
 * Runs VS Code's own Go to Definition at a position, as Cmd/Ctrl+click and F12 do.
 *
 * @param {vscode.TextDocument} document
 * @param {vscode.Position} position
 * @returns {Promise<vscode.LocationLink[]>}
 */
async function goToDefinition(document, position) {
    return vscode.commands.executeCommand('vscode.executeDefinitionProvider', document.uri, position);
}

suite('definitionsAt', () => {
    suiteSetup(async () => {
        await activateExtension();
    });

    // Empty the workspace after each test, so no test sees another test's specs.
    teardown(async () => {
        await emptyWorkspace();
    });

    // Happy path

    test('acid-links.NAVIGATION.1: opens the spec at the requirement line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First
            1-1: Sub`;
        const specUri = await writeFile('features/my-feature.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS.1-1' });
        const cursor = new vscode.Position(0, 10);

        await waitFor(async () => (await goToDefinition(document, cursor)).length > 0, 'The spec was never found');
        const links = await goToDefinition(document, cursor);

        assert.strictEqual(links.length, 1, 'Only one spec has this ACID');
        assert.strictEqual(links[0].targetUri.toString(), specUri.toString());
        assert.strictEqual(links[0].targetRange.start.line, 6);
    });

    test('acid-links.NAVIGATION.1: underlines the whole ACID', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1-1: Sub`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const acid = 'my-feature.ITEMS.1-1';
        const comment = `// See ${acid}`;
        const document = await vscode.workspace.openTextDocument({ content: comment });
        const cursor = new vscode.Position(0, comment.indexOf(acid) + 1);

        await waitFor(async () => (await goToDefinition(document, cursor)).length > 0, 'The spec was never found');
        const [link] = await goToDefinition(document, cursor);

        assert.strictEqual(document.getText(link.originSelectionRange), acid);
    });

    test('acid-links.NAVIGATION.2: opens the spec at the component line', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS' });
        const cursor = new vscode.Position(0, 10);

        await waitFor(async () => (await goToDefinition(document, cursor)).length > 0, 'The spec was never found');
        const [link] = await goToDefinition(document, cursor);

        assert.strictEqual(link.targetRange.start.line, 3);
    });

    test('acid-links.NAVIGATION.2: opens the spec at the constraint line', async () => {
        const yaml = `feature:
    name: my-feature
constraints:
    RULES:
        requirements:
            1: Rule`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.RULES' });
        const cursor = new vscode.Position(0, 10);

        await waitFor(async () => (await goToDefinition(document, cursor)).length > 0, 'The spec was never found');
        const [link] = await goToDefinition(document, cursor);

        assert.strictEqual(link.targetRange.start.line, 3);
    });

    // Edge cases

    test('acid-links.NAVIGATION.3: offers every spec with the feature name', async () => {
        const yaml = `feature:
    name: shared-name
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/shared-name.feature.yaml', yaml);
        await writeFile('other/shared-name.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({ content: '// See shared-name.ITEMS.1' });
        const cursor = new vscode.Position(0, 10);

        await waitFor(
            async () => (await goToDefinition(document, cursor)).length === 2,
            'Both specs named shared-name should be offered',
        );
    });

    test('acid-links.DIAGNOSTICS.2: still opens a deprecated requirement', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1:
                requirement: Old
                deprecated: true`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({ content: '// See my-feature.ITEMS.1' });
        const cursor = new vscode.Position(0, 10);

        await waitFor(async () => (await goToDefinition(document, cursor)).length > 0, 'The spec was never found');
        const [link] = await goToDefinition(document, cursor);

        assert.strictEqual(link.targetRange.start.line, 5);
    });

    test('acid-links.REFERENCES.1: works in a saved file of any type', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        const php = `<?php
// See my-feature.ITEMS.1`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const phpUri = await writeFile('src/Thing.php', php);
        const document = await vscode.workspace.openTextDocument(phpUri);
        const cursor = new vscode.Position(1, 10);

        await waitFor(
            async () => (await goToDefinition(document, cursor)).length > 0,
            'Go to Definition should work in a PHP file',
        );
    });

    // Error handling

    test('acid-links.NAVIGATION.1: offers nothing for an ACID that does not resolve', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const document = await vscode.workspace.openTextDocument({
            content: '// See my-feature.ITEMS.1\n// See my-feature.ITEMS.99',
        });
        const resolvedCursor = new vscode.Position(0, 10);
        const missingCursor = new vscode.Position(1, 10);

        // Wait for the spec to load first, so an empty result below can't just mean it hasn't loaded yet.
        await waitFor(
            async () => (await goToDefinition(document, resolvedCursor)).length > 0,
            'Test Error: the spec was never loaded',
        );
        const links = await goToDefinition(document, missingCursor);

        assert.deepStrictEqual(links, [], 'ITEMS has no requirement 99');
    });
});

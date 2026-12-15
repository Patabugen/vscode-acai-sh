/**
 * Makes sure broken and deprecated ACIDs are flagged, and nothing else is. If this is wrong, real
 * problems go unnoticed, or ordinary code fills the Problems panel with noise.
 *
 * @see findInvalidReferences
 */

const assert = require('assert');
const vscode = require('vscode');
const { SpecIndex } = require('../src/spec-index');
const { findInvalidReferences } = require('../src/reference-highlighter-invalid');
const { activateExtension, emptyWorkspace, waitFor, writeFile } = require('./helpers');

suite('findInvalidReferences', () => {
    suiteSetup(async () => {
        await activateExtension();
    });

    // Empty the workspace after each test, so no test sees another test's specs.
    teardown(async () => {
        await emptyWorkspace();
    });

    // Happy path

    test('acid-links.DIAGNOSTICS.1: flags an ACID whose requirement is missing', async () => {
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

        const [diagnostic] = findInvalidReferences(index, document);

        assert.strictEqual(diagnostic.message, 'Unknown ACID `my-feature.ITEMS.99`');
        assert.strictEqual(diagnostic.severity, vscode.DiagnosticSeverity.Warning);
        assert.strictEqual(document.getText(diagnostic.range), 'my-feature.ITEMS.99');
    });

    test('acid-links.DIAGNOSTICS.1: flags an ACID whose feature has no spec', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: '// See missing-feature.ITEMS.1' });

        const [diagnostic] = findInvalidReferences(index, document);

        assert.strictEqual(diagnostic.message, 'Unknown ACID `missing-feature.ITEMS.1`');
    });

    test('acid-links.DIAGNOSTICS.1: does not flag an ACID that resolves', async () => {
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

        const diagnostics = findInvalidReferences(index, document);

        assert.deepStrictEqual(diagnostics, [], 'my-feature.ITEMS.1 is in the spec');
    });

    test('acid-links.DIAGNOSTICS.3: flags a file only once it is open', async () => {
        const notes = '// See my-feature.ITEMS.99';
        const notesUri = await writeFile('notes.txt', notes);

        const diagnosticsWhileClosed = vscode.languages.getDiagnostics(notesUri);
        await vscode.workspace.openTextDocument(notesUri);

        assert.deepStrictEqual(diagnosticsWhileClosed, [], 'A file that is not open should not be flagged');
        await waitFor(
            () => vscode.languages.getDiagnostics(notesUri).length === 1,
            'The file was never flagged after it was opened',
        );
    });

    // Edge cases

    test('acid-links.DIAGNOSTICS.2: flags an ACID that resolves to a deprecated requirement', async () => {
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

        const [diagnostic] = findInvalidReferences(index, document);

        assert.strictEqual(diagnostic.message, 'Deprecated requirement `my-feature.ITEMS.1`');
        assert.strictEqual(diagnostic.severity, vscode.DiagnosticSeverity.Warning, 'It should be listed in Problems');
        assert.deepStrictEqual(diagnostic.tags, [vscode.DiagnosticTag.Deprecated], 'It should be struck through');
    });

    test('acid-links.DIAGNOSTICS.1: flags the README example ACID', async () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;
        await writeFile('features/my-feature.feature.yaml', yaml);
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'such as `my-feature.COMPONENT.1-1`' });

        const [diagnostic] = findInvalidReferences(index, document);

        assert.strictEqual(diagnostic.message, 'Unknown ACID `my-feature.COMPONENT.1-1`');
    });

    // Error handling

    test('acid-links.REFERENCES.3-1: does not flag code that looks like a partial ref', async () => {
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'const eol = os.EOL;' });

        const diagnostics = findInvalidReferences(index, document);

        assert.deepStrictEqual(diagnostics, [], 'os.EOL is code, not a ref');
    });

    test('acid-links.REFERENCES.3-1: does not flag a partial ref that does not resolve', async () => {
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

        const diagnostics = findInvalidReferences(index, document);

        assert.deepStrictEqual(diagnostics, [], 'A partial ref that does not resolve is plain text');
    });

    test('acid-links.REFERENCES.3-1: does not flag the README example partial ref', async () => {
        const index = new SpecIndex();
        await index.reload();
        const document = await vscode.workspace.openTextDocument({ content: 'or `my-feature.COMPONENT`' });

        const diagnostics = findInvalidReferences(index, document);

        assert.deepStrictEqual(diagnostics, [], 'A partial ref that does not resolve is plain text');
    });
});

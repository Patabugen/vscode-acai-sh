/**
 * Highlight ACID references so they look like links.
 *
 * @see test/reference-highlighter-valid.test.js
 */

const vscode = require('vscode');
const { findReferences } = require('./reference-finder');

/** @typedef {import('./spec-index').SpecIndex} SpecIndex */

/**
 * Returns the range of every ref in the document that resolves. Refs that don't resolve are left
 * out, so they stay plain text (acid-links.REFERENCES.3-1).
 *
 * @param {SpecIndex} index
 * @param {vscode.TextDocument} document
 * @returns {vscode.Range[]}
 */
function resolvedRanges(index, document) {
    return findReferences(document.getText())
        .filter((ref) => index.resolve(ref).length > 0)
        .map((ref) => new vscode.Range(document.positionAt(ref.start), document.positionAt(ref.end)));
}

/**
 * Highlights resolved refs in the theme's link colour, all the time rather than only on hover
 * (acid-links.REFERENCES.4). Refreshes when editors change, text changes or specs reload.
 *
 * @param {SpecIndex} index
 * @returns {vscode.Disposable}
 */
function startHighlighting(index) {
    const decoration = vscode.window.createTextEditorDecorationType({
        color: new vscode.ThemeColor('textLink.foreground'),
    });

    const highlight = () => {
        for (const editor of vscode.window.visibleTextEditors) {
            // The same documents Go to Definition works in.
            if (['file', 'untitled'].includes(editor.document.uri.scheme)) {
                editor.setDecorations(decoration, resolvedRanges(index, editor.document));
            }
        }
    };

    return vscode.Disposable.from(
        decoration,
        vscode.window.onDidChangeVisibleTextEditors(highlight),
        vscode.workspace.onDidChangeTextDocument(highlight),
        index.onDidChange(highlight),
    );
}

module.exports = { resolvedRanges, startHighlighting };

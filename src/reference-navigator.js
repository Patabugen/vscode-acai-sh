/**
 * Lets Cmd/Ctrl+click, F12 and Peek on an ACID or partial ref open the spec it points at.
 *
 * @see test/reference-navigator.test.js
 */

const vscode = require('vscode');
const { findReferences } = require('./reference-finder');

/**
 * Returns one link per spec the ref under the cursor points at, so VS Code offers every match
 * (acid-links.NAVIGATION.1, acid-links.NAVIGATION.2, acid-links.NAVIGATION.3).
 *
 * Deprecated requirements are linked like any other (acid-links.DIAGNOSTICS.2).
 *
 * @param {import('./spec-index').SpecIndex} index
 * @param {vscode.TextDocument} document
 * @param {vscode.Position} position
 * @returns {vscode.LocationLink[]}
 */
function definitionsAt(index, document, position) {
    // A ref never spans lines, so only the cursor's line is searched.
    const lineText = document.lineAt(position.line).text;
    const ref = findReferences(lineText).find(
        (candidate) => candidate.start <= position.character && position.character <= candidate.end,
    );

    if (!ref) {
        return [];
    }

    // Without this, VS Code underlines only the word under the mouse, which stops at `-` and `.`.
    const originSelectionRange = new vscode.Range(position.line, ref.start, position.line, ref.end);

    return index.resolve(ref).map((target) => ({
        originSelectionRange,
        targetUri: target.uri,
        targetRange: new vscode.Range(target.line, 0, target.line, 0),
    }));
}

module.exports = { definitionsAt };

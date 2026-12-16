/**
 * Makes resolved ACIDs and partial refs into document links, so Cmd/Ctrl+click opens their spec even
 * where another extension also links the text, such as PHP's `@see some.ACID.1`.
 *
 * Experimental: not yet in a spec.
 */

const vscode = require('vscode');
const { findReferences } = require('./reference-finder');

/**
 * Returns one link per resolved ref. A link has only one target, so where several specs share a
 * feature name it opens the first. Go to Definition still offers every match.
 *
 * @param {import('./spec-index').SpecIndex} index
 * @param {vscode.TextDocument} document
 * @returns {vscode.DocumentLink[]}
 */
function linksIn(index, document) {
    return findReferences(document.getText()).flatMap((ref) => {
        const [target] = index.resolve(ref);

        if (!target) {
            return [];
        }

        const range = new vscode.Range(document.positionAt(ref.start), document.positionAt(ref.end));
        // VS Code opens a file at the line named by an `L<n>` fragment, counted from 1.
        const link = new vscode.DocumentLink(range, target.uri.with({ fragment: `L${target.line + 1}` }));
        link.tooltip = 'Open spec';

        return [link];
    });
}

module.exports = { linksIn };

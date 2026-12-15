/**
 * Flags ACIDs that point at nothing, or at a deprecated requirement, so broken and outdated refs
 * show up in the editor and the Problems panel.
 *
 * @see test/reference-highlighter-invalid.test.js
 */

const vscode = require('vscode');
const { findReferences } = require('./reference-finder');

/** @typedef {import('./spec-index').SpecIndex} SpecIndex */

/**
 * Returns a warning for each ACID in the document that doesn't resolve, or that only resolves to
 * deprecated requirements.
 *
 * @param {SpecIndex} index
 * @param {vscode.TextDocument} document
 * @returns {vscode.Diagnostic[]}
 */
function findInvalidReferences(index, document) {
    const text = document.getText();

    /** @type {vscode.Diagnostic[]} */
    const diagnostics = [];

    for (const ref of findReferences(text)) {
        // Partial refs look like ordinary code, so they're never flagged (acid-links.REFERENCES.3-1).
        if (ref.requirementId === undefined) {
            continue;
        }

        const acid = text.slice(ref.start, ref.end);
        const range = new vscode.Range(document.positionAt(ref.start), document.positionAt(ref.end));
        const targets = index.resolve(ref);

        if (targets.length === 0) {
            // acid-links.DIAGNOSTICS.1
            const diagnostic = new vscode.Diagnostic(range, `Unknown ACID \`${acid}\``, vscode.DiagnosticSeverity.Warning);
            diagnostic.source = 'acai';
            diagnostics.push(diagnostic);
        } else if (targets.every((target) => target.deprecated)) {
            // The tag draws a strike-through, and Warning lists it in the Problems panel too
            // (acid-links.DIAGNOSTICS.2).
            const diagnostic = new vscode.Diagnostic(range, `Deprecated requirement \`${acid}\``, vscode.DiagnosticSeverity.Warning);
            diagnostic.source = 'acai';
            diagnostic.tags = [vscode.DiagnosticTag.Deprecated];
            diagnostics.push(diagnostic);
        }
    }

    return diagnostics;
}

/**
 * Keeps the warnings up to date for open files only (acid-links.DIAGNOSTICS.3). Refreshes when a
 * file is opened or changed and when specs reload, and clears a file's warnings when it closes.
 *
 * @param {SpecIndex} index
 * @returns {vscode.Disposable}
 */
function startFlaggingInvalidReferences(index) {
    const collection = vscode.languages.createDiagnosticCollection('acai');

    /** @param {vscode.TextDocument} document */
    const flag = (document) => {
        // The same documents Go to Definition works in.
        if (['file', 'untitled'].includes(document.uri.scheme)) {
            collection.set(document.uri, findInvalidReferences(index, document));
        }
    };

    return vscode.Disposable.from(
        collection,
        vscode.workspace.onDidOpenTextDocument(flag),
        vscode.workspace.onDidChangeTextDocument((event) => flag(event.document)),
        vscode.workspace.onDidCloseTextDocument((document) => collection.delete(document.uri)),
        index.onDidChange(() => vscode.workspace.textDocuments.forEach(flag)),
    );
}

module.exports = { findInvalidReferences, startFlaggingInvalidReferences };

/**
 * Starts the extension: loads the workspace's specs, keeps them up to date, and plugs the ACID
 * features into VS Code.
 */

const vscode = require('vscode');
const { SpecIndex } = require('./src/spec-index');
const { definitionsAt } = require('./src/reference-navigator');
const { linksIn } = require('./src/reference-document-links');
const { startHighlighting } = require('./src/reference-highlighter-valid');
const { startFlaggingInvalidReferences } = require('./src/reference-highlighter-invalid');
const { suggestYamlExtension } = require('./src/yaml-extension-suggester');

/**
 * @param {vscode.ExtensionContext} context
 */
async function activate(context) {
    const index = new SpecIndex();

    // VS Code disposes everything in `subscriptions` when the extension stops.
    context.subscriptions.push(
        index.watch(),
        startHighlighting(index),
        startFlaggingInvalidReferences(index),
        // Every file type, saved or not (acid-links.REFERENCES.1).
        vscode.languages.registerDefinitionProvider([{ scheme: 'file' }, { scheme: 'untitled' }], {
            provideDefinition: (document, position) => definitionsAt(index, document, position),
        }),
        vscode.languages.registerDocumentLinkProvider([{ scheme: 'file' }, { scheme: 'untitled' }], {
            provideDocumentLinks: (document) => linksIn(index, document),
        }),
    );

    // Waiting for the first load means activation finishes once specs are ready, which tests rely on.
    await index.reload();

    // Not awaited, so activation doesn't wait for the user to answer.
    suggestYamlExtension(index, context.globalState);
}

module.exports = { activate };

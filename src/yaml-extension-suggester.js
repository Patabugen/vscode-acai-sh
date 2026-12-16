/**
 * Spec checks need Red Hat's YAML extension, since VS Code only checks JSON against a schema by
 * itself (spec-validation.REQUIREMENTS.1). This offers to install it.
 *
 * @see test/yaml-extension-suggester.test.js
 */

const vscode = require('vscode');

const YAML_EXTENSION_ID = 'redhat.vscode-yaml';
const DONT_ASK_KEY = 'yamlExtensionSuggestion.dismissed';

/**
 * Suggests installing Red Hat's YAML extension when the workspace has a spec and the extension is
 * missing (spec-validation.REQUIREMENTS.2).
 *
 * @param {{ hasSpecs: boolean }} index
 * @param {Pick<vscode.Memento, 'get' | 'update'>} state
 */
async function suggestYamlExtension(index, state) {
    if (!index.hasSpecs || vscode.extensions.getExtension(YAML_EXTENSION_ID) || state.get(DONT_ASK_KEY)) {
        return;
    }

    const choice = await vscode.window.showInformationMessage(
        "Install Red Hat's YAML extension to check specs against the acai.sh format.",
        'Install',
        "Don't Ask Again",
    );

    if (choice === 'Install') {
        await vscode.commands.executeCommand('workbench.extensions.installExtension', YAML_EXTENSION_ID);
    } else if (choice === "Don't Ask Again") {
        await state.update(DONT_ASK_KEY, true);
    }
}

module.exports = { suggestYamlExtension };

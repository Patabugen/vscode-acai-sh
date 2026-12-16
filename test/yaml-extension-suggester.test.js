/**
 * Makes sure users are offered Red Hat's YAML extension once, and only when it would help.
 *
 * @see suggestYamlExtension
 */

const assert = require('assert');
const vscode = require('vscode');
const { suggestYamlExtension } = require('../src/yaml-extension-suggester');

// Red Hat's YAML extension isn't installed in the test copy of VS Code.
suite('suggestYamlExtension', () => {
    const { showInformationMessage } = vscode.window;
    const { executeCommand } = vscode.commands;

    /** @type {any[][]} */
    let shown;
    /** @type {any[][]} */
    let commands;
    /** @type {string | undefined} */
    let choice;

    setup(() => {
        shown = [];
        commands = [];
        choice = undefined;
        /** @type {any} */ (vscode.window).showInformationMessage = async (/** @type {any[]} */ ...args) => {
            shown.push(args);

            return choice;
        };
        /** @type {any} */ (vscode.commands).executeCommand = async (/** @type {any[]} */ ...args) => {
            commands.push(args);
        };
    });

    teardown(() => {
        vscode.window.showInformationMessage = showInformationMessage;
        vscode.commands.executeCommand = executeCommand;
    });

    /**
     * An in-memory stand-in for the extension's global state.
     */
    function memoryState() {
        /** @type {Record<string, any>} */
        const values = {};

        return {
            get: (/** @type {string} */ key) => values[key],
            update: async (/** @type {string} */ key, /** @type {any} */ value) => {
                values[key] = value;
            },
        };
    }

    // Happy path

    test('spec-validation.REQUIREMENTS.2: suggests the extension with Install and Don\'t Ask Again', async () => {
        const index = { hasSpecs: true };

        await suggestYamlExtension(index, memoryState());

        assert.strictEqual(shown.length, 1, 'no notification was shown');
        assert.deepStrictEqual(shown[0].slice(1), ['Install', "Don't Ask Again"]);
    });

    test('spec-validation.REQUIREMENTS.2: Install installs Red Hat\'s YAML extension', async () => {
        const index = { hasSpecs: true };
        choice = 'Install';

        await suggestYamlExtension(index, memoryState());

        assert.deepStrictEqual(commands, [['workbench.extensions.installExtension', 'redhat.vscode-yaml']]);
    });

    test('spec-validation.REQUIREMENTS.2: Don\'t Ask Again stops later suggestions', async () => {
        const index = { hasSpecs: true };
        const state = memoryState();
        choice = "Don't Ask Again";

        await suggestYamlExtension(index, state);
        await suggestYamlExtension(index, state);

        assert.strictEqual(shown.length, 1);
    });

    // Edge cases

    test('spec-validation.REQUIREMENTS.2: says nothing when the workspace has no specs', async () => {
        const index = { hasSpecs: false };

        await suggestYamlExtension(index, memoryState());

        assert.strictEqual(shown.length, 0);
    });
});

/**
 * Shared set-up for tests that drive VS Code itself: the test workspace, the running extension, and
 * results that arrive a little after the code that causes them.
 */

const assert = require('assert');
const vscode = require('vscode');

// The folder the test copy of VS Code opens. Each test writes the files it needs into it.
const workspaceUri = vscode.workspace.workspaceFolders[0].uri;

/**
 * Writes a file into the test workspace and returns its URI.
 *
 * @param {string} relativePath
 * @param {string} text
 */
async function writeFile(relativePath, text) {
    const uri = vscode.Uri.joinPath(workspaceUri, relativePath);

    await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(text));

    return uri;
}

/**
 * Deletes everything a test wrote into the workspace, so the next test starts empty.
 */
async function emptyWorkspace() {
    for (const [name] of await vscode.workspace.fs.readDirectory(workspaceUri)) {
        if (name !== '.gitignore') {
            await vscode.workspace.fs.delete(vscode.Uri.joinPath(workspaceUri, name), { recursive: true });
        }
    }
}

/**
 * Starts this extension, if VS Code hasn't already, and waits until its specs are loaded.
 *
 * It's found by name because `package.json` has no `publisher`, so its id isn't stable.
 */
async function activateExtension() {
    const extension = vscode.extensions.all.find((candidate) => candidate.packageJSON.name === 'acai-sh');

    assert.ok(extension, 'Test Error: the acai-sh extension is not installed in the test copy of VS Code');

    await extension.activate();
}

/**
 * Waits until `check` returns true, and fails with `message` if it hasn't after 5 seconds.
 *
 * VS Code reports file changes in the background, so a test polls for the result instead of
 * checking straight away.
 *
 * @param {() => boolean | Promise<boolean>} check
 * @param {string} message
 */
async function waitFor(check, message) {
    const deadline = Date.now() + 5000;

    while (!(await check())) {
        if (Date.now() > deadline) {
            assert.fail(message);
        }

        await new Promise((resolve) => setTimeout(resolve, 50));
    }
}

module.exports = { activateExtension, emptyWorkspace, waitFor, writeFile };

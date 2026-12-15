/**
 * Shared set-up for tests that drive VS Code itself, where results arrive a little after the code
 * that causes them.
 */

const assert = require('assert');

/**
 * Waits until `check` returns true, and fails with `message` if it hasn't after 5 seconds.
 *
 * VS Code reports file changes in the background, so a test polls for the result instead of
 * checking straight away.
 *
 * @param {() => boolean} check
 * @param {string} message
 */
async function waitFor(check, message) {
    const deadline = Date.now() + 5000;

    while (!check()) {
        if (Date.now() > deadline) {
            assert.fail(message);
        }

        await new Promise((resolve) => setTimeout(resolve, 50));
    }
}

module.exports = { waitFor };

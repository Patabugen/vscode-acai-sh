import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
	files: 'test/**/*.test.js',
	workspaceFolder: './test/fixtures/workspace',
	// Longer than waitFor's 5 seconds, so a slow result fails with waitFor's message, not a timeout.
	mocha: { timeout: 10000 },
});

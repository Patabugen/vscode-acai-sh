/**
 * Sets out what counts as an ACID or partial ref, and what doesn't. Add a test here whenever
 * those rules change.
 *
 * @see findReferences
 */

const assert = require('assert');
const { findReferences } = require('../src/reference-finder');

suite('findReferences', () => {
    // Happy path

    test('acid-links.REFERENCES.1: finds an ACID with a sub-requirement in a comment', () => {
        const comment = '// Implements my-feature.COMPONENT.1-1';

        const [ref] = findReferences(comment);

        assert.strictEqual(ref.featureName, 'my-feature');
        assert.strictEqual(ref.groupKey, 'COMPONENT');
        assert.strictEqual(ref.requirementId, '1-1');
    });

    test('acid-links.REFERENCES.1: finds a partial ref', () => {
        const sentence = 'Links to my-feature.COMPONENT';

        const [ref] = findReferences(sentence);

        assert.strictEqual(ref.featureName, 'my-feature');
        assert.strictEqual(ref.groupKey, 'COMPONENT');
        assert.strictEqual(ref.requirementId, undefined, 'A partial ref has no requirement');
    });

    test('acid-links.REFERENCES.1: gives the position of each ref in the text', () => {
        const acid = 'my-feature.COMPONENT.1-1';
        const partialRef = 'my-feature.RULES';
        const sentence = `see ${acid} and ${partialRef}`;

        const refs = findReferences(sentence);

        assert.deepStrictEqual(refs, [
            {
                start: sentence.indexOf(acid),
                end: sentence.indexOf(acid) + acid.length,
                featureName: 'my-feature',
                groupKey: 'COMPONENT',
                requirementId: '1-1',
            },
            {
                start: sentence.indexOf(partialRef),
                end: sentence.indexOf(partialRef) + partialRef.length,
                featureName: 'my-feature',
                groupKey: 'RULES',
                requirementId: undefined,
            },
        ]);
    });

    // Edge cases

    test('acid-links.REFERENCES.1: finds an ACID at the end of a sentence', () => {
        const sentence = 'See my-feature.COMPONENT.1.';

        const [ref] = findReferences(sentence);

        assert.strictEqual(ref.featureName, 'my-feature');
        assert.strictEqual(ref.groupKey, 'COMPONENT');
        assert.strictEqual(ref.requirementId, '1', 'The full stop should not be part of the ACID');
    });

    test('acid-links.REFERENCES.1: finds an ACID inside backticks', () => {
        const markdown = '`my-feature.FILTERS.1-1` is highlighted';

        const [ref] = findReferences(markdown);

        assert.strictEqual(ref.featureName, 'my-feature');
        assert.strictEqual(ref.groupKey, 'FILTERS');
        assert.strictEqual(ref.requirementId, '1-1');
    });

    test('acid-links.REFERENCES.1: finds an ACID in YAML', () => {
        const yaml = 'value: acid-links.SPECS.1';

        const [ref] = findReferences(yaml);

        assert.strictEqual(ref.featureName, 'acid-links');
        assert.strictEqual(ref.groupKey, 'SPECS');
        assert.strictEqual(ref.requirementId, '1');
    });

    test('acid-links.REFERENCES.1: finds the README examples', () => {
        const readme = 'such as `my-feature.COMPONENT.1-1` or `my-feature.COMPONENT`';

        const [acid, partialRef] = findReferences(readme);

        assert.strictEqual(acid.requirementId, '1-1');
        assert.strictEqual(partialRef.groupKey, 'COMPONENT');
        assert.strictEqual(partialRef.requirementId, undefined, 'The second example should be a partial ref');
    });

    // Code like this only counts as a ref once it's matched against a real spec.
    test('acid-links.REFERENCES.1: finds code that looks like a partial ref', () => {
        const code = 'os.EOL';

        const [ref] = findReferences(code);

        assert.strictEqual(ref.featureName, 'os');
        assert.strictEqual(ref.groupKey, 'EOL');
        assert.strictEqual(ref.requirementId, undefined);
    });

    test('acid-links.REFERENCES.1: ignores a note', () => {
        const note = 'my-feature.COMPONENT.1-note';

        const refs = findReferences(note);

        assert.deepStrictEqual(refs, [], 'A note should not be read as a ref');
    });

    test('acid-links.REFERENCES.1: ignores a version number', () => {
        const versionNumber = 'v1.2.3';

        const refs = findReferences(versionNumber);

        assert.deepStrictEqual(refs, [], 'A version number should not be read as a ref');
    });

    test('acid-links.REFERENCES.1: ignores a longer dotted name', () => {
        const code = 'process.env.NODE_ENV';

        const refs = findReferences(code);

        assert.deepStrictEqual(refs, [], 'Part of a longer dotted name should not be read as a ref');
    });

    test('acid-links.REFERENCES.1: ignores a name that starts with a capital', () => {
        const code = 'Math.PI';

        const refs = findReferences(code);

        assert.deepStrictEqual(refs, [], 'Feature names are lower case, so this should not be read as a ref');
    });
});

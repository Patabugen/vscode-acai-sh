const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parseSpec } = require('../src/spec-parser');

/**
 * Test we can parse an Acai feature file.
 *
 * @param {string} name
 */
function loadSpec(name) {
    return parseSpec(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));
}

// Lines count from 0, as VS Code does: the editor's line 7 is line 6 here.
suite('parseSpec', () => {
    const spec = loadSpec('spec-parser.yaml');

    test('reads the feature name', () => {
        assert.strictEqual(spec.featureName, 'my-feature');
    });

    test('acid-links.REFERENCES.3: reads a component and its line', () => {
        assert.strictEqual(spec.groups.ITEMS.line, 4);
    });

    test('acid-links.REFERENCES.3: reads a constraint and its line', () => {
        assert.strictEqual(spec.groups.RULES.line, 19);
    });

    test('acid-links.REFERENCES.2: reads a requirement and its line', () => {
        assert.deepStrictEqual(spec.groups.ITEMS.requirements['1'], { line: 6, deprecated: false });
    });

    test('acid-links.REFERENCES.2: reads a sub-requirement', () => {
        assert.deepStrictEqual(spec.groups.ITEMS.requirements['1-1'], { line: 7, deprecated: false });
    });

    test('acid-links.REFERENCES.2: reads a requirement written as an object', () => {
        assert.deepStrictEqual(spec.groups.ITEMS.requirements['2'], { line: 9, deprecated: false });
    });

    test('acid-links.REFERENCES.2: skips notes', () => {
        assert.strictEqual(spec.groups.ITEMS.requirements['1-note'], undefined);
    });

    test('acid-links.DIAGNOSTICS.2: marks a deprecated requirement', () => {
        assert.deepStrictEqual(spec.groups.ITEMS.requirements['3'], { line: 11, deprecated: true });
    });

    test('acid-links.DIAGNOSTICS.2: ignores deprecated on a whole component', () => {
        assert.deepStrictEqual(spec.groups.OLD.requirements['1'], { line: 17, deprecated: false });
    });

    test('acid-links.SPECS.3: throws on broken YAML', () => {
        assert.throws(() => parseSpec('feature: ['));
    });

    test('acid-links.SPECS.3: throws on a spec with no feature.name', () => {
        assert.throws(() => parseSpec('feature:\n    product: my-product\n'));
    });
});

/**
 * Makes sure specs are read correctly. If they aren't, ACIDs jump to the wrong line, or are
 * flagged when they shouldn't be.
 *
 * @see parseSpec
 */

const assert = require('assert');
const { parseSpec } = require('../src/spec-parser');

// Each spec starts straight after its opening backtick, and lines count from 0 as VS Code does,
// so `feature:` is line 0. The YAML sits at column 0 so its own indentation stays correct.
suite('parseSpec', () => {
    // Happy path

    test('reads the feature name', () => {
        const yaml = `feature:
    name: my-feature`;

        const spec = parseSpec(yaml);

        assert.strictEqual(spec.featureName, 'my-feature');
    });

    test('acid-links.REFERENCES.3: reads a component and its line', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;

        const spec = parseSpec(yaml);

        assert.strictEqual(spec.groups.ITEMS.line, 3);
    });

    test('acid-links.REFERENCES.3: reads a constraint and its line', () => {
        const yaml = `feature:
    name: my-feature
constraints:
    RULES:
        requirements:
            1: Rule`;

        const spec = parseSpec(yaml);

        assert.strictEqual(spec.groups.RULES.line, 3);
    });

    test('acid-links.REFERENCES.2: reads a requirement and its line', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First`;

        const spec = parseSpec(yaml);

        assert.deepStrictEqual(spec.groups.ITEMS.requirements['1'], { line: 5, deprecated: false });
    });

    test('acid-links.REFERENCES.2: reads a sub-requirement', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1-1: Sub`;

        const spec = parseSpec(yaml);

        assert.deepStrictEqual(spec.groups.ITEMS.requirements['1-1'], { line: 5, deprecated: false });
    });

    // Edge cases

    test('acid-links.REFERENCES.2: reads a requirement written as an object', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            2:
                requirement: Object form`;

        const spec = parseSpec(yaml);

        assert.deepStrictEqual(spec.groups.ITEMS.requirements['2'], { line: 5, deprecated: false });
    });

    test('acid-links.REFERENCES.2: skips notes', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1: First
            1-note: Note`;

        const spec = parseSpec(yaml);

        assert.strictEqual(spec.groups.ITEMS.requirements['1-note'], undefined, 'A note should not be read as a requirement');
    });

    test('acid-links.DIAGNOSTICS.2: marks a deprecated requirement', () => {
        const yaml = `feature:
    name: my-feature
components:
    ITEMS:
        requirements:
            1:
                requirement: Old
                deprecated: true`;

        const spec = parseSpec(yaml);

        assert.deepStrictEqual(spec.groups.ITEMS.requirements['1'], { line: 5, deprecated: true });
    });

    test('acid-links.DIAGNOSTICS.2: ignores deprecated on a whole component', () => {
        const yaml = `feature:
    name: my-feature
components:
    OLD:
        deprecated: true
        requirements:
            1: First`;

        const spec = parseSpec(yaml);

        assert.deepStrictEqual(spec.groups.OLD.requirements['1'], { line: 6, deprecated: false });
    });

    // Error handling

    test('acid-links.SPECS.3: throws on broken YAML', () => {
        const brokenYaml = 'feature: [';

        assert.throws(() => parseSpec(brokenYaml));
    });

    test('acid-links.SPECS.3: throws on a spec with no feature.name', () => {
        const specWithNoName = `feature:
    product: my-product`;

        assert.throws(() => parseSpec(specWithNoName));
    });
});

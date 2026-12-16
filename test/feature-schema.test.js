/**
 * Makes sure the schema accepts valid specs and flags broken ones. If it's wrong, users with Red
 * Hat's YAML extension see false errors, or miss real ones.
 *
 * @see schemas/feature.schema.json
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const { parse } = require('yaml');
const schema = require('../schemas/feature.schema.json');

const validate = new Ajv({ allErrors: true }).compile(schema);

/**
 * @param {string} yaml
 */
function isValid(yaml) {
    return validate(parse(yaml));
}

suite('feature.schema.json', () => {
    // Happy path

    test('spec-validation.IMPLEMENTATION.1: is registered for every spec', () => {
        const { contributes } = require('../package.json');

        assert.deepStrictEqual(contributes.yamlValidation, [
            { fileMatch: '*.feature.yaml', url: './schemas/feature.schema.json' },
        ]);
    });

    test('spec-validation.FORMAT.1: accepts a valid spec', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product.example.com
    version: 1.0.0
    description: Example
    prerequisites:
        - Something
components:
    ITEMS:
        name: Items
        requirements:
            1: First
            1-1: Sub
            1-note: Note
            2:
                requirement: Second
                note: Note
                deprecated: true
                replaced_by: [my-feature.ITEMS.3]
            3: Third
constraints:
    RULES_2:
        requirements:
            1: Rule`;

        assert.ok(isValid(yaml), JSON.stringify(validate.errors));
    });

    test('spec-validation.FORMAT.1: accepts this repo\'s own specs', () => {
        const folder = path.join(__dirname, '..', 'features', 'editor');

        for (const file of fs.readdirSync(folder)) {
            assert.ok(isValid(fs.readFileSync(path.join(folder, file), 'utf8')), `${file}: ${JSON.stringify(validate.errors)}`);
        }
    });

    test('spec-validation.FORMAT.2: allows keys the format doesn\'t define', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
    draft: true
components:
    ITEMS:
        owner: someone
        requirements:
            1: First`;

        assert.ok(isValid(yaml), JSON.stringify(validate.errors));
    });

    test('spec-validation.FORMAT.3: accepts an empty requirements map', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    LATER:
        requirements: {}`;

        assert.ok(isValid(yaml), JSON.stringify(validate.errors));
    });

    // Error handling

    test('spec-validation.FORMAT.1: flags a missing feature name', () => {
        const yaml = `feature:
    product: my-product`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags an upper-case feature name', () => {
        const yaml = `feature:
    name: My-Feature
    product: my-product`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a lower-case component key', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    items:
        requirements:
            1: First`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a component without requirements', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        description: No requirements`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags requirements written as a list', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        requirements:
            - 1. First`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a sub-sub-requirement', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        requirements:
            1-1-1: Too deep`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a -0 sub-requirement', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        requirements:
            1-0: Zero`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a requirement object without requirement text', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        requirements:
            1:
                deprecated: true`;

        assert.strictEqual(isValid(yaml), false);
    });

    test('spec-validation.FORMAT.1: flags a replaced_by entry that isn\'t an ACID', () => {
        const yaml = `feature:
    name: my-feature
    product: my-product
components:
    ITEMS:
        requirements:
            1:
                requirement: Old
                replaced_by: [ITEMS.2]`;

        assert.strictEqual(isValid(yaml), false);
    });
});

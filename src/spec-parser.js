/**
 * Reads a spec so the extension knows which ACIDs are real, and where each one lives.
 *
 * Everything that links, highlights or flags an ACID relies on what this file finds.
 *
 * @see test/spec-parser.test.js
 */

const { LineCounter, isMap, isScalar, parseDocument } = require('yaml');

/**
 * @typedef {{ line: number, deprecated: boolean }} ParsedRequirement
 * @typedef {{ line: number, requirements: Record<string, ParsedRequirement> }} ParsedGroup
 * @typedef {{ featureName: string, groups: Record<string, ParsedGroup> }} ParsedSpec
 */

/**
 * Reads a spec's feature name and the 0-based line of each component, constraint and requirement.
 *
 * Throws when the YAML can't be parsed or the spec has no feature name, because a spec with no name
 * can't be referenced (acid-links.SPECS.3).
 *
 * @param {string} text
 * @returns {ParsedSpec}
 */
function parseSpec(text) {
    const lineCounter = new LineCounter();
    const doc = parseDocument(text, { lineCounter });

    if (doc.errors.length > 0) {
        throw doc.errors[0];
    }

    const featureName = doc.getIn(['feature', 'name']);

    if (typeof featureName !== 'string' || featureName === '') {
        throw new Error('The spec has no feature.name.');
    }

    /** @param {import('yaml').Scalar} key */
    const lineOf = (key) => lineCounter.linePos(key.range[0]).line - 1;

    /** @type {Record<string, ParsedGroup>} */
    const groups = {};

    // Components and constraints share one object: the format forbids them sharing a key, and an ACID
    // doesn't say which kind it points to (acid-links.REFERENCES.2, acid-links.REFERENCES.3).
    for (const section of ['components', 'constraints']) {
        const groupMap = doc.get(section);

        if (!isMap(groupMap)) {
            continue;
        }

        for (const group of groupMap.items) {
            if (!isScalar(group.key)) {
                continue;
            }

            /** @type {Record<string, ParsedRequirement>} */
            const requirements = {};
            const requirementMap = isMap(group.value) ? group.value.get('requirements') : undefined;

            if (isMap(requirementMap)) {
                for (const requirement of requirementMap.items) {
                    if (!isScalar(requirement.key)) {
                        continue;
                    }

                    // YAML reads `1` as a number and `1-1` as a string, so ids are made strings.
                    const id = String(requirement.key.value);

                    // Notes sit next to requirements but are not requirements.
                    if (id.endsWith('-note')) {
                        continue;
                    }

                    // Only a requirement in object form can be deprecated (acid-links.DIAGNOSTICS.2).
                    requirements[id] = {
                        line: lineOf(requirement.key),
                        deprecated: isMap(requirement.value) && requirement.value.get('deprecated') === true,
                    };
                }
            }

            groups[String(group.key.value)] = { line: lineOf(group.key), requirements };
        }
    }

    return { featureName, groups };
}

module.exports = { parseSpec };

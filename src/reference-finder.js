/**
 * Spots anything in a file that looks like an ACID or partial ref, so the extension knows what it
 * might need to highlight, link or flag.
 *
 * It only judges how the text looks. Whether a ref points at a real spec is decided elsewhere.
 *
 * @see test/reference-finder.test.js
 */

/**
 * @typedef {object} Reference
 * @property {number} start Offset of the first character in the text.
 * @property {number} end Offset just after the last character.
 * @property {string} featureName
 * @property {string} groupKey A component or constraint key, such as `COMPONENT`.
 * @property {string | undefined} requirementId Such as `1` or `1-1`. Undefined for a partial ref.
 */

// Feature names are lower case and group keys start with a capital, as the feature.yaml format requires.
// The look-behind and look-ahead stop matches inside longer dotted names, such as `process.env.NODE_ENV`.
// A trailing full stop is allowed, so a ref can end a sentence.
const REFERENCE_PATTERN = /(?<![\w.-])([a-z0-9_-]+)\.([A-Z][A-Z0-9_]*)(?:\.(\d+(?:-\d+)?))?(?![\w-]|\.[\w-])/g;

/**
 * Finds every ACID and partial ref in some text, whatever the file type (acid-links.REFERENCES.1).
 *
 * It doesn't check that they point at a real spec.
 *
 * @param {string} text
 * @returns {Reference[]}
 */
function findReferences(text) {
    return Array.from(text.matchAll(REFERENCE_PATTERN), (match) => ({
        start: match.index,
        end: match.index + match[0].length,
        featureName: match[1],
        groupKey: match[2],
        requirementId: match[3],
    }));
}

module.exports = { findReferences };

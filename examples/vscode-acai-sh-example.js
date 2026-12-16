/**
 * Each kind of reference the extension supports, for testing by hand. Refs point at this repo's own
 * specs in features/editor/.
 *
 * @see acid-links.NAVIGATION.1
 */
class AcaiExample {
    /**
     * A sub-requirement: acid-links.REFERENCES.3-1
     * A partial ref to a component: acid-links.NAVIGATION
     * A constraint ACID: acid-links.DUMMY.1, and a partial ref to one: acid-links.DUMMY
     *
     * @see acid-links.NAVIGATION
     */
    linked() {
        // An ACID can end a sentence, as in acid-links.REFERENCES.1.
        // 2 refs on one line: acid-links.NAVIGATION.2 and spec-validation.FORMAT.1
        const acid = 'acid-links.DIAGNOSTICS.1'; // Refs in strings link too.
        /* A block comment: acid-links.DIAGNOSTICS.2 */
        const template = `A template string: acid-links.REFERENCES.4, then ${acid}`;

        return template;
    }

    /**
     * An ACID with no matching requirement shows a warning: @see acid-links.NAVIGATION.99
     * A partial ref with no matching spec stays plain text: missing-feature.COMPONENT
     */
    flagged() {}
}

module.exports = { AcaiExample };

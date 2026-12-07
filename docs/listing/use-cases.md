# Use cases for the listing

Draft for step 4 of the Claude directory's submission form, "Use cases". The example questions below got real answers from the local server on 7 December 2026.

## Primary use cases

1. **Find where Jung states a relation.** A reader asks where Jung links two ideas. Claude answers with the relation, the volume and paragraph, and a short quotation. Example: "Where does Jung link the shadow to projection?"
2. **Check a citation.** A reader has a volume and paragraph and wants to know what the atlas draws from it. Example: "What does the atlas hold for CW 12, paragraph 404?"
3. **Survey a concept.** A reader wants the relations of one concept, grouped by kind of relation. Example: "What does Jung relate to individuation?"
4. **Trace how two concepts connect.** Claude shows the direct relations and the concepts that both share. Example: "How are the anima and the mother archetype related?"
5. **Tell Jung's own claims from what he reports.** Jung often reports what alchemists and theologians held. Each reference says whose claim the passage is. Example: "Does Jung say in his own voice that Mercurius is the dragon, or does he report it?"
6. **Cite the atlas.** Claude gives the release, its coverage, the licence and the citation. Example: "How do I cite the atlas?"

## Who uses it

Students and researchers of analytical psychology, writers who quote Jung, and readers of the Collected Works who want the paragraph behind a claim.

## What users need before they connect

Nothing. The connector needs no account, no sign-in and no setup. It has one address for everyone.

## Reads or writes

Reads only. All six tools declare `readOnlyHint: true`. The connector holds no user data and changes nothing anywhere.

## What it does not do

- It holds eleven volumes of the Collected Works. For the others it says that it holds nothing.
- It returns short quotations with their references. It does not return the text of the Collected Works.
- It runs no free-form queries. The site's SPARQL service does that.

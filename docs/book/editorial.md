# Editorial and accessible-figure policy

## Chapter contract

Use the same sequence in every chapter:

**Incident -> outcomes/prerequisites -> mental model -> simpler alternative ->
decision/trade-off -> running implementation -> failure -> evidence ->
practical milestone -> transfer -> exit checklist.**

The authored source is `frontend/src/data/bookGuide.json`, combined with
PRD-derived chapter metadata by `npm run book:build`. This generates the
chapter guides and traceability package; `npm run book:check` detects drift.
Do not rewrite normative PRDs merely to hide an implementation gap.

Keep four labels distinct:

- **Runs today:** literal behavior exercised by implementation/tests.
- **Illustrative design:** snippets, diagrams, or algorithms not implemented.
- **External configuration required:** Azure credentials or full-stack Temporal.
- **Production work remaining:** identity, migrations, recovery, load, operations.

Every architectural decision should answer: what simpler option was rejected,
what evidence justifies the increment, what new failure surface it creates,
and what observation would trigger reconsideration.

## Figure selection

The generated [shortlist](figures.md) suggests implementation, successful lab,
and budget failure figures per chapter. These are **candidates**, not approved
layouts or a requirement to print all available screenshots.

Every companion chapter now embeds its seven chapter-specific screenshots
beside the relevant teaching sections: overview, learning contract,
implementation, successful execution, budget failure, understanding check,
and answer explanation. Each includes descriptive alternative text, a stable
figure ID, a caption, and a reading prompt. Execution figures link to their
actual captured JSON envelopes. The generator verifies PNG hashes/dimensions,
chapter mapping, and execution trace/status before writing chapter content.

To update both the companion chapters and the original author writing guides,
run these commands from `frontend`:

```bash
npm run screenshots:book
npm run book:build -- --with-writing-guides
npm run book:check -- --with-writing-guides
node --test scripts/book-figures.test.mjs scripts/build-book.test.mjs
```

The screenshot command executes synthetic chapter labs and a real Temporal
workflow; use the running full stack in deterministic mode. It excludes the
retired Book Readiness page. Older captures of retired screens remain
historical assets, not current navigation.

Without `--with-writing-guides`, generation changes only the companion package.
With it, each original guide receives a marked screenshot section; original
author text outside that section is preserved. Keep author edits outside
`companion-screenshots:start` / `companion-screenshots:end` markers. A repeated
generation replaces that section rather than appending duplicate figures.
The original guides remain writing plans, not completed book manuscripts.

1. Give each selected figure one question it answers.
2. Crop to the component proving that point; do not shrink an entire dashboard.
3. Add numbered callouts for input, boundary, actual status, and evidence.
4. Explain the observation in the caption and surrounding text.
5. Keep final book numbering separate from stable source identifiers.
6. Regenerate after UI changes and retain the figure manifest/version.

For print, calculate required pixels as `printed width in inches × target PPI`.
A 4.5-inch-wide figure at 300 PPI requires 1350 pixels of useful horizontal
content. A nominal 2x browser capture is not automatically a readable print
figure: font size and crop matter. Proof at the final trim size in grayscale.

Use editable vector architecture/sequence diagrams where appropriate. The
existing Mermaid source is a starting point, not a claim that every desired
diagram has been drawn. Avoid provider logos without checking usage terms.

## Accessibility

- Provide a short text alternative explaining the figure's purpose.
- For complex diagrams, include a longer description with nodes, boundaries,
  direction, failure paths, and what the reader should conclude.
- Never use color as the only status indicator; retain labels/reason codes.
- Keep code and essential tables as text, not screenshot-only content.
- Test keyboard navigation, headings, focus, reduced motion, contrast, and
  mobile layout; a visual capture alone does not certify accessibility.

## Claims and errata

Do not replace missing measurements with plausible numbers. Explicitly label
mocked tests, synthetic tasks, deterministic adapters, virtual-clock retries,
on-demand dependencies, and unsupported production claims.

Publish the companion version and source manifest alongside the book edition.
An erratum should record chapter/figure, observed behavior, expected contract,
reproduction command, environment, affected version, and verified correction.
Do not include credentials/private source content in an erratum.

Human editorial selection, callout composition, independent accessibility
review, final print proofs, and a hosted errata channel are still pending.

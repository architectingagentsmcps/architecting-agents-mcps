import guides from '../data/bookGuide.json';
import type { ChapterContent } from '../data/project';
import { Card } from './Page';

export function ChapterLearning({ chapter }: { chapter: ChapterContent }) {
  const guide = guides.find((g) => g.number === chapter.number);
  if (!guide) throw new Error(`Missing book guide for chapter ${chapter.number}`);
  return (
    <Card title="Learning contract & architectural decision">
      <p className="eyebrow">Before you implement · prerequisites: {chapter.dependencies}</p>
      <h3>You should be able to</h3>
      <ul className="ticks">
        <li>{chapter.outcome}</li>
        <li>Explain the simpler alternative and the evidence needed to justify added complexity.</li>
        <li>Demonstrate the milestone below and distinguish observed behavior from design options.</li>
      </ul>
      <div className="grid-2">
        <div className="callout good">
          <h3>Runs today</h3><p>{guide.implemented}</p>
        </div>
        <div className="callout warn">
          <h3>Not established by this lab</h3><p>{guide.limits}</p>
        </div>
      </div>
      <p className="small muted">Default chat is deterministic extraction. Azure chat is optional and must be configured; embeddings and agent role proposals remain deterministic. Code Explained snippets are teaching sketches, not literal runtime implementations. <a href="#/kb/models">Inspect the active model mode.</a></p>
      <h3>Why not the simpler solution?</h3>
      <div className="table-wrap">
        <table className="table">
          <caption>Chapter {chapter.number} decision record</caption>
          <thead><tr><th>Option / condition</th><th>Decision and consequence</th></tr></thead>
          <tbody>
            <tr><th>Simpler baseline</th><td>{guide.baseline}</td></tr>
            <tr><th>When the increment is justified</th><td>{guide.decision}</td></tr>
            <tr><th>Cost / trade-off</th><td>{guide.tradeoff}</td></tr>
            <tr><th>Revisit trigger</th><td>{guide.revisit}</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Practical milestone</h3>
      <p>{guide.exercise}</p>
      <p className="small">Start with the synthetic objective <code>{guide.objective}</code>. Predict the outcome, run the lab, then retain its actual result, reason code, evidence, and trace.</p>
      <ul className="ticks">{guide.acceptance.map((criterion) => <li key={criterion}>{criterion}</li>)}</ul>
      <h3>Failure experiment everyone must run</h3>
      <p>Select <strong>Budget exhausted</strong>. The current runtime forces a one-step budget and must terminate with <code>BUDGET_EXHAUSTED</code>, not a successful result. Restore the happy scenario and compare both envelopes. Chapter-specific exercises above test additional boundaries; not every named scenario changes every handler.</p>
      <h3>Transfer and evidence</h3>
      <p>{chapter.transfer}</p>
      <p className="small">Implementation: {guide.files.map((file) => <code className="chip" key={file}>{file}</code>)} Regression evidence: <code>{guide.test}</code>. A passing regression test does not establish model quality, load capacity, or production readiness.</p>
    </Card>
  );
}

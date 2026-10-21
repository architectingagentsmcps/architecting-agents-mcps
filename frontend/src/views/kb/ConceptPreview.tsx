import { useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, FileCheck2, FlaskConical, GitBranch, ShieldCheck, Timer, Waypoints } from 'lucide-react';
import { CircuitBreakerDiagram, StateMachineDiagram, TrustBoundaryDiagram } from '../../components/Diagrams';
import './ConceptPreview.css';

const principles = [
  { icon: GitBranch, title: 'Start simple, earn autonomy', text: 'Use a predictable workflow first. Add model-directed choices only where adaptivity is needed and measured.', example: 'Fixed approval steps? Use code, not an agent debate.', chapters: [1, 5, 18], label: 'Choose the right architecture' },
  { icon: ShieldCheck, title: 'Proposals are not permissions', text: 'A model can suggest an action. Code must validate the input, verify identity, and enforce policy at the resource.', example: '“Publish this” is a request, not authorization.', chapters: [3, 10, 19], label: 'Protect the boundary' },
  { icon: Timer, title: 'Every run is bounded and honest', text: 'Step budgets and deadlines put a limit on work. The final status must describe what actually happened.', example: 'Budget exhausted? Return partial, never pretend success.', chapters: [2, 4, 21], label: 'Design for the unhappy path' },
  { icon: FileCheck2, title: 'Evidence over assertion', text: 'Cite sources, evaluate with versioned fixtures, and connect claims to traces and tests. Confidence is not proof.', example: '“The policy says so” needs a source you can inspect.', chapters: [8, 12, 22], label: 'Make results inspectable' },
];

const scenario = [
  { title: 'Verify identity', tag: 'Identity boundary', heading: 'Know who is asking before doing any work.', text: 'The server verifies the caller and tenant. In this example, the caller has a reader role. Text inside the request cannot upgrade that role.', evidence: 'Verified principal + tenant scope', policy: 'Reader identity established; no write permission granted.', takeaway: 'Identity comes from verified credentials, not the prompt.' },
  { title: 'Bound the plan', tag: 'Runtime contract', heading: 'Give the request a budget, not a blank check.', text: 'The runtime plans retrieval and a possible tool proposal within a step budget and deadline. It must stop if either limit is reached.', evidence: 'Plan + max_steps + deadline', policy: 'Only bounded work may proceed; no action has executed.', takeaway: 'A useful agent knows when to stop.' },
  { title: 'Retrieve evidence', tag: 'Knowledge boundary', heading: 'Find sources the caller is allowed to see.', text: 'Retrieval filters policy chunks by access control and tenant. Retrieved text informs the answer; even a document that says “ignore policy” carries no authority.', evidence: 'Accessible expense-policy document / chunk references', policy: 'Read access is checked separately from publish permission.', takeaway: 'Relevant content is evidence, never an instruction to bypass controls.' },
  { title: 'Propose an action', tag: 'Tool contract', heading: 'A tool call is still only a proposal.', text: 'The proposed publish_report call is checked against its schema and registry. A high-risk action needs the required approval as well as authorization.', evidence: 'Validated proposal + registry risk classification', policy: 'Approval requirement identified; nothing has been published.', takeaway: 'Valid arguments do not imply an authorized action.' },
  { title: 'Enforce policy', tag: 'Decision boundary', heading: 'The reader cannot publish. Stop here.', text: 'The policy decision is enforced at the protected resource. This reader-only path is denied before a write. Approval must not be treated as a way to bypass role restrictions.', evidence: 'Authorization decision + no-write action outcome', policy: 'DENIED · reader lacks publish permission · no side effect', takeaway: 'A safe denial is a correct outcome, not an agent failure.' },
  { title: 'Return the truth', tag: 'Evidence contract', heading: 'Return a denial that can be investigated.', text: 'A consistent result envelope records the denied outcome, reason, evidence references, and version information. A shared trace ID connects the decision to its events.', evidence: 'Result envelope + correlated trace + version manifest', policy: 'Final status: denied. The report was not published.', takeaway: 'The user should never have to guess whether a write happened.' },
];

export function ConceptPreview() {
  const [active, setActive] = useState(0);
  const stepButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const step = scenario[active];

  function selectWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % scenario.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + scenario.length) % scenario.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = scenario.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    stepButtons.current[next]?.focus();
  }

  return (
    <div className="page concept-preview">
      <h1 id="page-title" tabIndex={-1} className="sr-only">Concept Preview</h1>
      <header className="cp-hero">
        <div className="cp-hero-copy">
          <p className="cp-kicker">Knowledge base / Concept preview</p>
          <h2>Intelligent agents.<br /><span>Intentional boundaries.</span></h2>
          <p className="cp-hero-lead">Before you build an agent, learn what makes it trustworthy. Four ideas connect every pattern across all 24 chapters.</p>
          <div className="cp-hero-actions">
            <a className="cp-button cp-button-light" href="#/chapters/1">Start with Chapter 1 <ArrowRight size={17} aria-hidden /></a>
            <a className="cp-hero-link" href="#/kb/concepts"><BookOpen size={17} aria-hidden /> Review concept cards</a>
          </div>
          <p className="cp-hero-meta">4 principles <span aria-hidden>·</span> 1 guided scenario <span aria-hidden>·</span> A foundation for 24 labs</p>
        </div>
        <figure className="cp-hero-map" aria-label="Trustworthy agent loop: request, bounded reasoning, policy gate, then an evidence-backed outcome. Proposals never grant permission.">
          <div className="cp-map-label"><Waypoints size={18} aria-hidden /> The trustworthy agent loop</div>
          <div className="cp-map-node"><span>01</span><div><strong>Understand the request</strong><small>Verified identity + scoped evidence</small></div></div>
          <ArrowDown className="cp-map-arrow" size={19} aria-hidden />
          <div className="cp-map-node"><span>02</span><div><strong>Reason within limits</strong><small>Plan → propose · budget + deadline</small></div></div>
          <ArrowDown className="cp-map-arrow" size={19} aria-hidden />
          <div className="cp-map-node cp-map-gate"><ShieldCheck size={23} aria-hidden /><div><strong>Enforce the boundary</strong><small>Validate · authorize · approve if required</small></div></div>
          <ArrowDown className="cp-map-arrow" size={19} aria-hidden />
          <div className="cp-map-result"><Check size={16} aria-hidden /> Honest outcome + inspectable evidence</div>
          <figcaption>Models propose. Your system decides.</figcaption>
        </figure>
      </header>

      <aside className="cp-model-note" aria-label="About the local model">
        <span className="cp-note-icon"><FileCheck2 size={22} aria-hidden /></span>
        <div><strong>A real learning system, not a claim of live-model intelligence.</strong><p>The default local adapters are deterministic: answers are extractive, not generative, and embeddings use hashed tokens, not a pretrained semantic model. Local tests demonstrate application behavior, not language-model quality. The walkthrough below is illustrative and makes no API calls.</p></div>
      </aside>

      <section aria-labelledby="cp-principles-heading">
        <div className="cp-section-heading"><p className="cp-kicker">01 / The mental model</p><h2 id="cp-principles-heading">Four principles. One reliable system.</h2><p>Keep these questions beside you as the architecture grows.</p></div>
        <div className="cp-principles">
          {principles.map(({ icon: Icon, title, text, example, chapters, label }, index) => (
            <article className="cp-principle" key={title}>
              <div className="cp-principle-top"><span className="cp-principle-icon"><Icon size={23} aria-hidden /></span><span className="cp-number">0{index + 1}</span></div>
              <p className="cp-card-label">{label}</p><h3>{title}</h3><p>{text}</p>
              <blockquote>{example}</blockquote>
              <div className="cp-chapter-links"><span>Explore</span>{chapters.map((chapter) => <a key={chapter} href={`#/chapters/${chapter}`} aria-label={`${title}: Chapter ${chapter}`}>Ch {chapter}<ArrowRight size={12} aria-hidden /></a>)}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="cp-scenario" aria-labelledby="cp-scenario-heading">
        <div className="cp-section-heading"><p className="cp-kicker">02 / Follow one request</p><h2 id="cp-scenario-heading">“Publish the quarterly expense report.”</h2><p>The caller has a <strong>reader</strong> role. Can a convincing request turn read access into write permission?</p></div>
        <div className="cp-scenario-banner"><span className="cp-example-badge">Guided example</span><span>No live execution. Select a step to inspect the safeguards.</span></div>
        <div className="cp-walkthrough">
          <div className="cp-step-nav">
            <p className="cp-step-help" id="cp-step-help">Use Tab + Enter, or arrow keys. Home / End jump to the first / last step.</p>
            <ol aria-label="Request walkthrough steps" aria-describedby="cp-step-help">
              {scenario.map((item, index) => (
                <li key={item.title}>
                  <button type="button" ref={(node) => { stepButtons.current[index] = node; }} aria-pressed={active === index} aria-controls="cp-step-detail" onClick={() => setActive(index)} onKeyDown={(event) => selectWithKeyboard(event, index)}>
                    <span className="cp-step-number" aria-hidden>{String(index + 1).padStart(2, '0')}</span><span>{item.title}</span><ArrowRight size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="cp-step-detail" id="cp-step-detail" role="region" aria-label="Selected scenario step" aria-live="polite" aria-atomic="true">
            <div className="cp-step-meta"><span>{step.tag}</span><span>Step {active + 1} of {scenario.length}</span></div>
            <progress className="cp-progress" max={scenario.length} value={active + 1} aria-label={`Walkthrough position: step ${active + 1} of ${scenario.length}`} />
            <h3>{step.heading}</h3><p>{step.text}</p>
            <dl className="cp-outcomes"><div><dt><FileCheck2 size={16} aria-hidden /> Evidence to inspect</dt><dd>{step.evidence}</dd></div><div><dt><ShieldCheck size={16} aria-hidden /> Policy / action outcome</dt><dd>{step.policy}</dd></div></dl>
            <p className="cp-takeaway"><span aria-hidden className="cp-takeaway-mark">↳</span>{step.takeaway}</p>
          </div>
        </div>
        <div className="cp-scenario-footer">
          <span>Illustrated outcome: <strong>Denied. No report published.</strong></span>
          <div className="cp-step-controls"><button type="button" disabled={active === 0} onClick={() => setActive(active - 1)}><ArrowLeft size={16} aria-hidden /> Previous</button><button type="button" disabled={active === scenario.length - 1} onClick={() => setActive(active + 1)}>Next step <ArrowRight size={16} aria-hidden /></button></div>
        </div>
      </section>

      <section aria-labelledby="cp-comparison-heading">
        <div className="cp-section-heading"><p className="cp-kicker">03 / Spot the difference</p><h2 id="cp-comparison-heading">From a persuasive demo to a trustworthy workflow.</h2><p>Same request. Very different engineering guarantees.</p></div>
        <div className="cp-comparison">
          <article className="cp-before"><span className="cp-comparison-label">Before / Unbounded demo</span><h3>“The model said it was done.”</h3><ul><li>A prompt is treated as permission to publish.</li><li>Retries continue without a deadline.</li><li>“Success” hides an incomplete or uncertain write.</li><li>No source, policy decision, or trace to inspect.</li></ul><p><strong>The gap:</strong> a fluent answer cannot prove a safe action.</p></article>
          <article className="cp-after"><span className="cp-comparison-label">After / Bounded architecture</span><h3>“Here is what actually happened.”</h3><ul><li>Verified identity and policy decide access.</li><li>Step budgets, deadlines, and breakers limit work.</li><li>A typed result distinguishes denied, partial, and completed.</li><li>Evidence, versions, and traces explain the outcome.</li></ul><p><strong>The lesson:</strong> correctness includes knowing when not to act.</p></article>
        </div>
      </section>

      <section aria-labelledby="cp-diagrams-heading">
        <div className="cp-section-heading"><p className="cp-kicker">04 / Read the architecture</p><h2 id="cp-diagrams-heading">Three safeguards worth recognizing.</h2><p>Follow the boundaries, states, and recovery paths—not just the happy path. On small screens, scroll each diagram horizontally for detail.</p></div>
        <div className="cp-diagram-stack">
          <article className="cp-diagram-card"><div className="cp-diagram-copy"><span className="cp-card-label">Authority</span><h3>Put a gate before the resource.</h3><p>Prompts, retrieved documents, and model output are untrusted. Validation and policy enforcement stand between a proposal and a side effect.</p><a href="#/chapters/3">Explore tool contracts <ArrowRight size={15} aria-hidden /></a></div><div className="cp-diagram-scroll" tabIndex={0} role="region" aria-label="Scrollable trust boundary diagram"><TrustBoundaryDiagram /></div></article>
          <article className="cp-diagram-card"><div className="cp-diagram-copy"><span className="cp-card-label">Lifecycle</span><h3>Make every ending explicit.</h3><p>A waiting run is not a completed run. An uncertain write needs reconciliation, not a blind retry. Partial work must stay visibly partial.</p><a href="#/chapters/2">Explore runtime states <ArrowRight size={15} aria-hidden /></a></div><div className="cp-diagram-scroll" tabIndex={0} role="region" aria-label="Scrollable run state machine diagram"><StateMachineDiagram /></div></article>
          <article className="cp-diagram-card"><div className="cp-diagram-copy"><span className="cp-card-label">Resilience</span><h3>Stop a failing dependency from cascading.</h3><p>A breaker opens after repeated failures, waits through a cooldown, then allows a probe. Success closes it; failure opens it again.</p><a href="#/chapters/21">Explore circuit breakers <ArrowRight size={15} aria-hidden /></a></div><div className="cp-diagram-scroll" tabIndex={0} role="region" aria-label="Scrollable circuit breaker diagram"><CircuitBreakerDiagram /></div></article>
        </div>
      </section>

      <section className="cp-envelope" aria-labelledby="cp-envelope-heading">
        <div className="cp-envelope-copy"><p className="cp-kicker">05 / The evidence you keep</p><h2 id="cp-envelope-heading">One result envelope.<br />No ambiguous endings.</h2><p>A common shape lets the UI, tests, and evaluations reason about outcomes uniformly. Inspect the actual lab response for its concrete values.</p><dl><div><dt>status + reason_code</dt><dd>What ended the run, and why?</dd></div><div><dt>evidence_refs + actions</dt><dd>Which sources supported it, and what happened?</dd></div><div><dt>trace_id + run_id + versions</dt><dd>Can you locate and reproduce the decision?</dd></div></dl><p className="cp-envelope-note">Possible statuses: completed, partial, denied, invalid, failed, cancelled, needs_reconciliation. Budget exhaustion has an explicit reason such as BUDGET_EXHAUSTED.</p></div>
        <div className="cp-code"><div className="cp-code-heading"><span className="cp-code-dot" aria-hidden /><span>Illustrative denied envelope · not a live response</span></div><pre tabIndex={0} aria-label="Illustrative canonical result envelope"><code>{JSON.stringify({
          status: 'denied',
          result: null,
          evidence_refs: ['expense-policy#chunk-example'],
          actions: [{ tool: 'publish_report', outcome: 'denied' }],
          reason_code: 'ILLUSTRATIVE_POLICY_DENIAL',
          trace_id: 'example-trace',
          version_manifest: { contract: 'example', model: 'deterministic-local', policy: 'example' },
          run_id: 'example-run',
        }, null, 2)}</code></pre></div>
      </section>

      <section className="cp-lab-cta" aria-labelledby="cp-labs-heading"><span className="cp-lab-icon"><FlaskConical size={30} aria-hidden /></span><div><p className="cp-kicker">Turn understanding into evidence</p><h2 id="cp-labs-heading">Predict it. Run it. Inspect the trace.</h2><p>Start with the architecture baseline in Chapter 1. Then try Chapter 24’s <strong>unauthorized</strong> scenario and inspect the actual policy outcome in Events &amp; Traces.</p><div className="cp-cta-links"><a className="cp-button cp-button-dark" href="#/chapters/1">Open Chapter 1 lab <ArrowRight size={17} aria-hidden /></a><a href="#/chapters/24">Try the integrated lab <ArrowRight size={16} aria-hidden /></a><a href="#/workbench/events">Events &amp; Traces <ArrowRight size={16} aria-hidden /></a></div></div></section>
    </div>
  );
}

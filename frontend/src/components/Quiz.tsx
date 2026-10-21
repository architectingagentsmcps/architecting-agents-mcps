import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';
import type { QuizSet } from '../data/quizzes';

export function Quiz({ set }: { set: QuizSet }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
  }, [set.id]);

  const score = useMemo(() => set.questions.filter((q) => answers[q.id] === q.answer).length, [answers, set]);
  const answered = Object.keys(answers).length;
  const total = set.questions.length;
  const pct = Math.round((score / total) * 100);

  const reset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <form
      className="quiz"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        document.getElementById(`quiz-result-${set.id}`)?.focus();
      }}
    >
      {submitted && (
        <div className={`quiz-result ${pct >= 80 ? 'good' : pct >= 50 ? 'warn' : 'bad'}`} id={`quiz-result-${set.id}`} tabIndex={-1} role="status">
          <Award size={22} aria-hidden />
          <div>
            <strong>{score} / {total} correct ({pct}%)</strong>
            <p>{pct >= 80 ? 'Strong grasp — review any misses below.' : pct >= 50 ? 'Partial understanding — read the explanations and revisit the chapter.' : 'Revisit the chapter concepts, then reset and try again.'}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={reset}><RotateCcw size={14} aria-hidden /> Reset</button>
        </div>
      )}
      <ol className="quiz-list">
        {set.questions.map((q, qi) => {
          const chosen = answers[q.id];
          const correct = chosen === q.answer;
          return (
            <li key={q.id} className="quiz-item">
              <fieldset>
                <legend><span className="quiz-num">Q{qi + 1}.</span> {q.prompt}</legend>
                <div className="quiz-options">
                  {q.options.map((opt, oi) => {
                    const id = `${q.id}-o${oi}`;
                    let cls = 'quiz-option';
                    if (submitted && oi === q.answer) cls += ' is-correct';
                    else if (submitted && oi === chosen) cls += ' is-wrong';
                    return (
                      <label key={id} htmlFor={id} className={cls}>
                        <input
                          type="radio"
                          id={id}
                          name={q.id}
                          checked={chosen === oi}
                          disabled={submitted}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                        />
                        <span>{opt}</span>
                        {submitted && oi === q.answer && <CheckCircle2 size={16} aria-label="correct answer" />}
                        {submitted && oi === chosen && oi !== q.answer && <XCircle size={16} aria-label="your answer, incorrect" />}
                      </label>
                    );
                  })}
                </div>
                {submitted && (
                  <p className={`quiz-explain ${correct ? 'good' : 'bad'}`}>
                    <strong>{chosen === undefined ? 'Not answered. ' : correct ? 'Correct. ' : 'Not quite. '}</strong>
                    {q.explanation}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="quiz-actions">
        {!submitted ? (
          <>
            <span className="muted">{answered} of {total} answered</span>
            <button type="submit" className="btn btn-primary" disabled={answered === 0}>Check answers</button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={reset}><RotateCcw size={14} aria-hidden /> Reset quiz</button>
        )}
      </div>
    </form>
  );
}

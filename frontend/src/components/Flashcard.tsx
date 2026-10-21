import { useState } from 'react';
import { RotateCw } from 'lucide-react';

export function Flashcard({ front, back, tag }: { front: string; back: string; tag?: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      className={`flashcard ${flipped ? 'is-flipped' : ''}`}
      aria-pressed={flipped}
      aria-label={flipped ? `Answer: ${back}. Press to show the question.` : `Question: ${front}. Press to reveal the answer.`}
      onClick={() => setFlipped((f) => !f)}
    >
      <span className="flash-inner">
        <span className="flash-face flash-front" aria-hidden={flipped}>
          {tag && <span className="flash-tag">{tag}</span>}
          <span className="flash-text">{front}</span>
          <span className="flash-hint"><RotateCw size={13} aria-hidden /> Flip</span>
        </span>
        <span className="flash-face flash-back" aria-hidden={!flipped}>
          {tag && <span className="flash-tag">{tag}</span>}
          <span className="flash-text">{back}</span>
          <span className="flash-hint"><RotateCw size={13} aria-hidden /> Back</span>
        </span>
      </span>
    </button>
  );
}

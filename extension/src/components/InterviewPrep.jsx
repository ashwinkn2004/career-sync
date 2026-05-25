import { useState } from 'react';

export default function InterviewPrep({ questions = [] }) {
  const [openIndex, setOpenIndex] = useState(null);

  if (!questions.length) return null;

  return (
    <div className="card fade-in">
      <div className="card-title">🎤 Interview Prep ({questions.length} Questions)</div>
      {questions.map((q, i) => {
        const isOpen = openIndex === i;
        const question = typeof q === 'string' ? q : q.question;
        const tip = typeof q === 'object' ? q.tip : null;

        return (
          <div key={i} className="interview-item">
            <div
              className="interview-question"
              onClick={() => setOpenIndex(isOpen ? null : i)}
            >
              <span className="interview-q-num">Q{i + 1}.</span>
              <span style={{ flex: 1 }}>{question}</span>
              <span className={`interview-chevron ${isOpen ? 'open' : ''}`}>▾</span>
            </div>
            {isOpen && tip && (
              <div className="interview-tip">
                <strong>💡 Tip: </strong>{tip}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

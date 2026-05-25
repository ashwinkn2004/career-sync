import { useEffect, useState } from 'react';

function getScoreClass(score) {
  if (score >= 75) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

function getScoreLabel(score) {
  if (score >= 75) return 'Strong Match 🎯';
  if (score >= 50) return 'Decent Match ⚡';
  return 'Needs Work 🔧';
}

export default function ScoreRing({ score }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const cls = getScoreClass(score);
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  useEffect(() => {
    let start = 0;
    const end = score;
    const duration = 1200;
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = end / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setAnimatedScore(end);
        clearInterval(timer);
      } else {
        setAnimatedScore(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [score]);

  return (
    <div className="score-section fade-in">
      <div className="score-ring-container">
        <svg className="score-ring-svg" width="80" height="80" viewBox="0 0 80 80">
          <circle className="score-ring-bg" cx="40" cy="40" r={radius} />
          <circle
            className={`score-ring-fill ${cls}`}
            cx="40" cy="40" r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="score-label">
          <div className={`score-number ${cls}`}>{animatedScore}</div>
          <div className="score-percent">/ 100</div>
        </div>
      </div>
      <div className="score-meta">
        <h3>{getScoreLabel(score)}</h3>
        <p>
          {score >= 75
            ? 'You are a great fit for this role. Apply with confidence!'
            : score >= 50
            ? 'Good foundation. Address the missing skills to boost your chances.'
            : 'Significant gaps detected. Review the improvements below.'}
        </p>
      </div>
    </div>
  );
}

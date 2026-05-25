export default function AnalysisReport({ analysis }) {
  const { summary, strengths = [], improvements = [], elevator_pitch } = analysis;

  return (
    <div className="fade-in">
      {/* Summary */}
      {summary && (
        <div className="card section-gap">
          <div className="card-title">📋 Summary</div>
          <div className="summary-text">{summary}</div>
        </div>
      )}

      {/* Elevator Pitch */}
      {elevator_pitch && (
        <div className="pitch-card section-gap">
          <div className="card-title" style={{ marginBottom: 6 }}>💡 Your Elevator Pitch</div>
          <div className="pitch-text">{elevator_pitch}</div>
        </div>
      )}

      {/* Strengths */}
      {strengths.length > 0 && (
        <div className="card section-gap">
          <div className="card-title">💪 Strengths</div>
          <ul className="report-list">
            {strengths.map((s, i) => (
              <li key={i} className="report-item strength">
                <span className="bullet" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {improvements.length > 0 && (
        <div className="card section-gap">
          <div className="card-title">🔧 How to Improve</div>
          <ul className="report-list">
            {improvements.map((imp, i) => (
              <li key={i} className="report-item improvement">
                <span className="bullet" />
                <span>{imp}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

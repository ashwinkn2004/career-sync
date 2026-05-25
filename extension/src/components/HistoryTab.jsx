import { useEffect, useState } from 'react';

function getScoreClass(score) {
  if (score >= 75) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

export default function HistoryTab() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      // Dev fallback
      setHistory([
        { id: 1, date: '25 May', match_score: 82, title: 'Senior Engineer', company: 'Acme Corp', platform: 'LinkedIn' },
        { id: 2, date: '24 May', match_score: 61, title: 'Backend Dev', company: 'Startup X', platform: 'Wellfound' },
        { id: 3, date: '23 May', match_score: 44, title: 'SDE Intern', company: 'BigTech', platform: 'Internshala' },
      ]);
      return;
    }
    chrome.storage.local.get(['careersync_history'], (result) => {
      setHistory(result.careersync_history || []);
    });
  }, []);

  const clearHistory = () => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.remove(['careersync_history'], () => setHistory([]));
    } else {
      setHistory([]);
    }
  };

  if (history.length === 0) {
    return (
      <div className="empty-history">
        <div className="icon">🕐</div>
        <p>No history yet.<br /><strong>Analyze a job</strong> to see it here.</p>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{history.length} analyzed job{history.length !== 1 ? 's' : ''}</span>
        <button className="btn btn-secondary btn-sm" onClick={clearHistory}>🗑 Clear</button>
      </div>

      {history.map((item) => {
        const cls = getScoreClass(item.match_score);
        return (
          <div key={item.id} className="history-item fade-in">
            <div className={`history-score ${cls}`}>{item.match_score}</div>
            <div className="history-meta">
              <div className="history-title">{item.title}</div>
              <div className="history-company">{item.company}</div>
              <div className="history-date">{item.date} · {item.platform}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

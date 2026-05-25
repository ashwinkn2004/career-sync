import { useState } from 'react';
import { openGmail } from '../utils/gmail';

export default function EmailPanel({ emailData, loading, error, onGenerate, analysis, jobData }) {
  const [recruiterName, setRecruiterName] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [copied, setCopied] = useState(false);

  // Sync textarea when emailData arrives
  if (emailData && emailBody !== emailData.body && !loading) {
    setEmailBody(emailData.body);
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(`Subject: ${emailData.subject}\n\n${emailBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGmail = () => {
    openGmail(emailData.subject, emailBody);
  };

  const canGenerate = analysis && jobData;

  return (
    <div className="fade-in">
      {!analysis && (
        <div className="card" style={{ textAlign: 'center', padding: '20px 14px' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>📊</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.5 }}>
            Run an <strong style={{ color: 'var(--text-primary)' }}>ATS Analysis</strong> first on the
            Analyze tab, then come back to generate your cold email.
          </p>
        </div>
      )}

      {analysis && (
        <>
          <div className="card">
            <div className="card-title">✉️ Cold Email Generator</div>
            <div className="input-label">Recruiter / Hiring Manager Name (optional)</div>
            <input
              className="recruiter-input"
              type="text"
              placeholder="e.g. Priya Sharma"
              value={recruiterName}
              onChange={(e) => setRecruiterName(e.target.value)}
            />
            <button
              className="btn btn-primary"
              onClick={() => onGenerate(recruiterName)}
              disabled={loading || !canGenerate}
            >
              {loading ? '⏳ Generating...' : '✨ Generate Cold Email'}
            </button>
          </div>

          {error && <div className="error-banner">⚠️ {error}</div>}

          {loading && (
            <div className="card">
              <div className="skeleton skeleton-line w-80" style={{ height: 14, marginBottom: 10 }} />
              <div className="skeleton skeleton-line w-100" />
              <div className="skeleton skeleton-line w-100" />
              <div className="skeleton skeleton-line w-100" />
              <div className="skeleton skeleton-line w-80" />
              <div className="skeleton skeleton-line w-60" style={{ marginTop: 10 }} />
            </div>
          )}

          {emailData && !loading && (
            <div className="fade-in">
              <div className="card">
                <div className="email-subject">
                  <span>Subject: </span>{emailData.subject}
                </div>
                <textarea
                  className="email-textarea"
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                />
                <div className="email-actions">
                  <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                    {copied ? '✅ Copied!' : '📋 Copy'}
                  </button>
                  <button className="btn btn-accent" onClick={handleGmail}>
                    📬 Open in Gmail
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { openGmail } from '../utils/gmail';

export default function EmailPanel({ emailData, loading, error, onGenerate, analysis, jobData, resumeFile }) {
  const [recruiterName, setRecruiterName] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [copied, setCopied] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');

  // Email Finder States
  const [showFinder, setShowFinder] = useState(false);
  const [domain, setDomain] = useState('');
  const [copiedEmail, setCopiedEmail] = useState('');

  // Pre-populate domain based on company name
  useEffect(() => {
    if (jobData?.company) {
      let compName = jobData.company.toLowerCase();
      // Remove common suffixes and company types
      const suffixes = [
        /\bcorp\b/g, /\bcorporation\b/g, /\binc\b/g, /\bco\b/g, 
        /\bltd\b/g, /\bllc\b/g, /\bpvt\b/g, /\blimited\b/g, 
        /\bindia\b/g, /\btechnologies\b/g, /\btech\b/g, /\bsolutions\b/g
      ];
      suffixes.forEach(pattern => {
        compName = compName.replace(pattern, '');
      });
      
      const cleanComp = compName
        .replace(/[^a-z0-9]/g, '') // remove remaining non-alphanumeric characters
        .trim();
        
      setDomain(cleanComp ? `${cleanComp}.com` : '');
    }
  }, [jobData?.company]);

  // Pre-fill recipient email from scraped emails on page
  useEffect(() => {
    if (jobData?.scrapedEmails && jobData.scrapedEmails.length > 0) {
      setRecipientEmail(jobData.scrapedEmails[0]);
    }
  }, [jobData?.scrapedEmails]);

  // Sync textarea when emailData arrives
  useEffect(() => {
    if (emailData && !loading) {
      setEmailBody(emailData.body);
    }
  }, [emailData, loading]);

  const handleCopy = () => {
    if (!emailData) return;
    navigator.clipboard.writeText(`Subject: ${emailData.subject}\n\n${emailBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGmail = () => {
    if (!emailData) return;
    // Auto-download resume so it's ready to attach in Gmail
    if (resumeFile) {
      const url = URL.createObjectURL(resumeFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = resumeFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    openGmail(emailData.subject, emailBody, recipientEmail);
  };

  const handleCopyEmail = (email) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(''), 2000);
  };

  const getGuessedEmails = () => {
    if (!domain) return [];
    const emails = [
      `hr@${domain}`,
      `careers@${domain}`,
      `jobs@${domain}`,
      `info@${domain}`
    ];
    if (recruiterName.trim()) {
      const parts = recruiterName.trim().toLowerCase().split(/\s+/);
      const first = parts[0] || '';
      const last = parts[1] || '';
      if (first && last) {
        emails.unshift(`${first}.${last}@${domain}`);
        emails.unshift(`${first}@${domain}`);
        emails.unshift(`${first[0]}${last}@${domain}`);
        emails.unshift(`${first}${last[0]}@${domain}`);
      } else if (first) {
        emails.unshift(`${first}@${domain}`);
      }
    }
    return [...new Set(emails)];
  };

  const handleGoogleSearch = () => {
    const comp = jobData?.company || '';
    const q = `"${comp}" AND ("email" OR "contact" OR "hr" OR "careers" OR "@${domain || 'domain.com'}")`;
    const url = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank');
    }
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
          {/* Cold Email Inputs */}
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

          {/* Email Finder widget */}
          <div className="card">
            <div 
              className="card-title" 
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: showFinder ? '10px' : '0px' }}
              onClick={() => setShowFinder(!showFinder)}
            >
              <span>🔍 Recruiter Email Finder</span>
              <span style={{ fontSize: 10, color: 'var(--primary-light)' }}>{showFinder ? 'Hide ▲' : 'Show ▼'}</span>
            </div>

            {/* Collapsed Scraped Email View */}
            {!showFinder && jobData?.scrapedEmails && jobData.scrapedEmails.length > 0 && (
              <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Found:</span>
                {jobData.scrapedEmails.map((email, idx) => (
                  <button 
                    key={idx} 
                    className="email-badge-scraped"
                    onClick={() => handleCopyEmail(email)}
                    title="Click to copy"
                  >
                    📬 {email} {copiedEmail === email ? '(Copied!)' : ''}
                  </button>
                ))}
              </div>
            )}

            {showFinder && (
              <div className="fade-in" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
                {jobData?.scrapedEmails && jobData.scrapedEmails.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div className="input-label" style={{ color: 'var(--success)', marginBottom: 6 }}>📬 Found on Job Page:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {jobData.scrapedEmails.map((email, idx) => (
                        <button
                          key={idx}
                          className="email-badge-scraped"
                          onClick={() => handleCopyEmail(email)}
                          title="Click to copy"
                        >
                          {email} {copiedEmail === email ? '✅' : '📋'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="input-label">Company Domain</div>
                <input
                  className="recruiter-input"
                  type="text"
                  placeholder="e.g. acme.com"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  style={{ marginBottom: 10 }}
                />

                <div className="input-label">Guessed Patterns (Click to copy)</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                  {getGuessedEmails().length === 0 ? (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Enter domain to see guesses.</span>
                  ) : (
                    getGuessedEmails().map((email, idx) => (
                      <button
                        key={idx}
                        className={`email-badge ${copiedEmail === email ? 'copied' : ''}`}
                        onClick={() => handleCopyEmail(email)}
                        type="button"
                      >
                        {email} {copiedEmail === email ? '✅' : '📋'}
                      </button>
                    ))
                  )}
                </div>

                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={handleGoogleSearch}
                  style={{ width: '100%', fontSize: 11 }}
                  type="button"
                >
                  🌐 Search HR Contact on Google
                </button>
              </div>
            )}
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
                {/* Recipient Email Field */}
                <div className="input-label" style={{ marginBottom: 4 }}>📨 Send To (Recipient Email)</div>
                <input
                  className="recruiter-input"
                  type="email"
                  placeholder="e.g. hr@company.com"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  style={{ marginBottom: 10 }}
                />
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
                {resumeFile && (
                  <div style={{ marginTop: 8, fontSize: 10, color: 'var(--success)', display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center' }}>
                    <span>📎</span>
                    <span>Clicking "Open in Gmail" will also download <strong>{resumeFile.name}</strong> — then attach it in Gmail.</span>
                  </div>
                )}
                {!resumeFile && (
                  <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-secondary)', display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center', opacity: 0.8 }}>
                    <span>⚠️</span>
                    <span>Please attach your resume manually in Gmail.</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

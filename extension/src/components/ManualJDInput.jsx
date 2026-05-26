import { useState } from 'react';

export default function ManualJDInput({ onSubmit }) {
  const [description, setDescription] = useState('');
  const [charCount, setCharCount] = useState(0);

  const handleDescChange = (e) => {
    setDescription(e.target.value);
    setCharCount(e.target.value.length);
  };

  const handleSubmit = () => {
    if (!description.trim()) {
      alert('Please paste a job description first.');
      return;
    }
    // Extract any email addresses from the pasted JD
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}/g;
    const foundEmails = [...new Set(description.match(emailRegex) || [])].filter(e => {
      const domain = e.split('@')[1]?.toLowerCase();
      const ignored = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'example.com'];
      return domain && !ignored.some(ig => domain.includes(ig));
    });

    onSubmit({
      platform: 'Manual',
      title: 'Job',
      company: '',
      location: '',
      description: description.trim(),
      scrapedEmails: foundEmails,
    });
  };

  return (
    <div className="card fade-in" style={{ marginTop: 8 }}>
      <div className="card-title" style={{ marginBottom: 10 }}>
        📋 Paste Job Description
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>
        Not on a supported job board? Paste the job description below and CareerSync will analyse it for you.
      </p>

      <div className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Job Description</span>
        <span style={{ color: charCount > 50 ? 'var(--success)' : 'var(--text-muted)', fontSize: 10 }}>
          {charCount} chars
        </span>
      </div>
      <textarea
        className="email-textarea"
        placeholder={"Paste the full job description here...\n\nRole: Flutter Developer Intern\nResponsibilities:\n• Develop and maintain mobile apps\n• ..."}
        value={description}
        onChange={handleDescChange}
        style={{ minHeight: 150, marginBottom: 12, fontSize: 11 }}
      />

      <button
        className="btn btn-primary"
        onClick={handleSubmit}
        disabled={charCount < 30}
      >
        ✅ Use This JD
      </button>
    </div>
  );
}

import { useState, useEffect } from 'react';
import Header from './components/Header';
import JobCard from './components/JobCard';
import ResumeUpload from './components/ResumeUpload';
import ScoreRing from './components/ScoreRing';
import SkillTags from './components/SkillTags';
import AnalysisReport from './components/AnalysisReport';
import InterviewPrep from './components/InterviewPrep';
import EmailPanel from './components/EmailPanel';
import HistoryTab from './components/HistoryTab';
import ManualJDInput from './components/ManualJDInput';
import { useJobData } from './hooks/useAnalysis';
import { useAnalysis } from './hooks/useAnalysis';
import { fileToBase64, base64ToFile } from './utils/file';

const TABS = [
  { id: 'analyze', label: 'Analyze', icon: '🎯' },
  { id: 'email', label: 'Email', icon: '✉️' },
  { id: 'history', label: 'History', icon: '🕐' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('analyze');
  const [resumeFile, setResumeFile] = useState(null);
  const [manualJobData, setManualJobData] = useState(null);

  const { jobData, loading: jobLoading, error: jobError } = useJobData();

  // Use manual data as override when site is unsupported
  const effectiveJobData = manualJobData || jobData;
  const {
    analysis, emailData,
    loadingAnalysis, loadingEmail,
    analysisError, emailError,
    analyze, generateEmail,
  } = useAnalysis();

  // Load cached resume from storage on mount
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['cached_resume'], (result) => {
        if (result.cached_resume) {
          const { name, type, base64 } = result.cached_resume;
          try {
            const file = base64ToFile(base64, name, type);
            setResumeFile(file);
          } catch (e) {
            console.error('Failed to load cached resume:', e);
          }
        }
      });
    }
  }, []);

  const handleResumeChange = async (file) => {
    setResumeFile(file);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      if (file) {
        try {
          const base64 = await fileToBase64(file);
          chrome.storage.local.set({
            cached_resume: {
              name: file.name,
              type: file.type,
              base64: base64
            }
          });
        } catch (e) {
          console.error('Failed to cache resume:', e);
        }
      } else {
        chrome.storage.local.remove(['cached_resume']);
      }
    }
  };

  const platform = effectiveJobData?.platform || 'Unknown';

  const handleAnalyze = () => {
    if (!resumeFile) { alert('Please upload your resume first.'); return; }
    if (!effectiveJobData?.description) { alert('Job description not found. Please paste it manually below.'); return; }
    analyze(
      resumeFile,
      effectiveJobData.description,
      effectiveJobData.company,
      effectiveJobData.title,
      effectiveJobData.platform
    );
  };

  const handleGenerateEmail = (recruiterName) => {
    if (!analysis?.resume_text) { alert('Please run analysis first.'); return; }
    generateEmail(
      analysis.resume_text,
      effectiveJobData.description,
      recruiterName,
      effectiveJobData.company,
      effectiveJobData.title,
      effectiveJobData.platform
    );
  };

  return (
    <div className="app-wrapper">
      <Header platform={platform} />

      {/* Tab Navigation */}
      <div className="tab-nav">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tab-content">

        {/* ── ANALYZE TAB ── */}
        {activeTab === 'analyze' && (
          <div>
            {/* Job Details — hide when error (manual form shows instead) or when manual data active */}
            {!manualJobData && (jobLoading || jobData) && (
              <JobCard jobData={jobData} loading={jobLoading} error={null} />
            )}

            {/* Manual JD input — shown when auto-detection failed and no manual data yet */}
            {jobError && !manualJobData && (
              <ManualJDInput onSubmit={setManualJobData} />
            )}

            {/* Manual JD active card */}
            {manualJobData && (
              <div className="card fade-in">
                <div className="job-title">{manualJobData.title}</div>
                {manualJobData.company && <div className="job-company">🏢 {manualJobData.company}</div>}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', background: 'var(--bg-card-hover)', padding: '2px 7px', borderRadius: 10 }}>📋 Manual Entry</span>
                  <button
                    onClick={() => setManualJobData(null)}
                    style={{ fontSize: 10, color: 'var(--primary-light)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    ✏️ Change JD
                  </button>
                </div>
              </div>
            )}

            {/* Resume Upload — shown when job data is available (auto or manual) */}
            {(!!effectiveJobData && !jobLoading) && (
              <>
                <div className="card-title" style={{ marginBottom: 5 }}>📄 Your Resume</div>
                <ResumeUpload file={resumeFile} onFile={handleResumeChange} />

                <button
                  className="btn btn-primary"
                  onClick={handleAnalyze}
                  disabled={loadingAnalysis || !resumeFile || jobLoading}
                  style={{ marginBottom: 12 }}
                >
                  {loadingAnalysis ? '⏳ Analyzing...' : '🚀 Run ATS Analysis'}
                </button>
              </>
            )}

            {/* Analysis Error */}
            {analysisError && <div className="error-banner">⚠️ {analysisError}</div>}

            {/* Loading Skeleton */}
            {loadingAnalysis && (
              <div>
                <div className="card">
                  <div className="skeleton skeleton-line w-80" style={{ height: 14 }} />
                  <div className="skeleton skeleton-line w-60" style={{ height: 11, marginTop: 6 }} />
                </div>
                <div className="card">
                  <div className="skeleton skeleton-line w-100" />
                  <div className="skeleton skeleton-line w-100" />
                  <div className="skeleton skeleton-line w-60" />
                </div>
              </div>
            )}

            {/* Results */}
            {analysis && !loadingAnalysis && (
              <>
                <ScoreRing score={analysis.match_score} />
                <SkillTags matched={analysis.matched_skills} missing={analysis.missing_skills} />
                <AnalysisReport analysis={analysis} />
                <InterviewPrep questions={analysis.interview_questions} />

                {/* CTA to Email tab */}
                <button
                  className="btn btn-secondary"
                  style={{ marginTop: 4 }}
                  onClick={() => setActiveTab('email')}
                >
                  ✉️ Generate Cold Email →
                </button>
              </>
            )}
          </div>
        )}

        {/* ── EMAIL TAB ── */}
        {activeTab === 'email' && (
          <EmailPanel
            emailData={emailData}
            loading={loadingEmail}
            error={emailError}
            onGenerate={handleGenerateEmail}
            analysis={analysis}
            jobData={effectiveJobData}
            resumeFile={resumeFile}
          />
        )}

        {/* ── HISTORY TAB ── */}
        {activeTab === 'history' && <HistoryTab />}
      </div>

      <footer className="footer">
        © {new Date().getFullYear()} CareerSync · Made with ❤️ by{' '}
        <a href="https://github.com/ashwinkn" target="_blank" rel="noreferrer">
          ashwinkn
        </a>{' '}
        (<a href="https://github.com/ashwinkn2004" target="_blank" rel="noreferrer">
          ashwinkn2004
        </a>)
      </footer>
    </div>
  );
}

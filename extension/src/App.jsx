import { useState } from 'react';
import Header from './components/Header';
import JobCard from './components/JobCard';
import ResumeUpload from './components/ResumeUpload';
import ScoreRing from './components/ScoreRing';
import SkillTags from './components/SkillTags';
import AnalysisReport from './components/AnalysisReport';
import InterviewPrep from './components/InterviewPrep';
import EmailPanel from './components/EmailPanel';
import HistoryTab from './components/HistoryTab';
import { useJobData } from './hooks/useAnalysis';
import { useAnalysis } from './hooks/useAnalysis';

const TABS = [
  { id: 'analyze', label: 'Analyze', icon: '🎯' },
  { id: 'email', label: 'Email', icon: '✉️' },
  { id: 'history', label: 'History', icon: '🕐' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('analyze');
  const [resumeFile, setResumeFile] = useState(null);

  const { jobData, loading: jobLoading, error: jobError } = useJobData();
  const {
    analysis, emailData,
    loadingAnalysis, loadingEmail,
    analysisError, emailError,
    analyze, generateEmail,
  } = useAnalysis();

  const platform = jobData?.platform || 'Unknown';

  const handleAnalyze = () => {
    if (!resumeFile) { alert('Please upload your resume first.'); return; }
    if (!jobData?.description) { alert('Job description not found. Make sure you are on a supported job page.'); return; }
    analyze(resumeFile, jobData.description);
  };

  const handleGenerateEmail = (recruiterName) => {
    if (!analysis?.resume_text) { alert('Please run analysis first.'); return; }
    generateEmail(analysis.resume_text, jobData.description, recruiterName);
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
            {/* Job Details */}
            <JobCard jobData={jobData} loading={jobLoading} error={jobError} />

            {/* Resume Upload */}
            {!jobError && (
              <>
                <div className="card-title" style={{ marginBottom: 5 }}>📄 Your Resume</div>
                <ResumeUpload file={resumeFile} onFile={setResumeFile} />

                <button
                  className="btn btn-primary"
                  onClick={handleAnalyze}
                  disabled={loadingAnalysis || !resumeFile || jobLoading || !!jobError}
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
            jobData={jobData}
          />
        )}

        {/* ── HISTORY TAB ── */}
        {activeTab === 'history' && <HistoryTab />}
      </div>
    </div>
  );
}

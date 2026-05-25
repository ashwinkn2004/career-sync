import { useState, useEffect, useCallback } from 'react';

const BACKEND = 'http://localhost:8000';

export function useJobData() {
  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchJobData = useCallback(() => {
    setLoading(true);
    setError(null);

    if (typeof chrome === 'undefined' || !chrome.runtime) {
      // Dev mode fallback
      setTimeout(() => {
        setJobData({
          platform: 'LinkedIn',
          title: 'Senior Software Engineer',
          company: 'Acme Corp',
          location: 'Bengaluru, India',
          description: 'We are looking for a passionate Senior Software Engineer to design, build and maintain excellent software...',
        });
        setLoading(false);
      }, 600);
      return;
    }

    chrome.runtime.sendMessage({ type: 'GET_JOB_DATA' }, (response) => {
      setLoading(false);
      if (chrome.runtime.lastError || !response) {
        setError('Open a supported job page first (LinkedIn, Indeed, Naukri, Internshala, or Wellfound).');
        return;
      }
      if (!response.success) {
        setError(response.error || 'Could not read job data from this page.');
        return;
      }
      const data = response.data;
      if (!data.title && !data.description) {
        setError('Job data not detected. Try refreshing the job page.');
        return;
      }
      setJobData(data);
    });
  }, []);

  useEffect(() => {
    fetchJobData();
  }, [fetchJobData]);

  return { jobData, loading, error, refetch: fetchJobData };
}

export function useAnalysis() {
  const [analysis, setAnalysis] = useState(null);
  const [emailData, setEmailData] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [emailError, setEmailError] = useState(null);

  const analyze = useCallback(async (resumeFile, jobDescription, company, title, platform) => {
    setLoadingAnalysis(true);
    setAnalysisError(null);
    setAnalysis(null);

    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('job_description', jobDescription);

      const res = await fetch(`${BACKEND}/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Server error: ${res.status}`);
      }

      const data = await res.json();
      setAnalysis(data);

      // Save to history
      saveToHistory(data, jobDescription, company, title, platform);
    } catch (e) {
      setAnalysisError(e.message || 'Analysis failed. Make sure the backend is running.');
    } finally {
      setLoadingAnalysis(false);
    }
  }, []);

  const generateEmail = useCallback(async (resumeText, jobDescription, recruiterName, companyName, jobTitle, platform) => {
    setLoadingEmail(true);
    setEmailError(null);
    setEmailData(null);

    try {
      const res = await fetch(`${BACKEND}/generate-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume_text: resumeText,
          job_description: jobDescription,
          recruiter_name: recruiterName || 'Hiring Manager',
          company_name: companyName || '',
          job_title: jobTitle || '',
          platform: platform || '',
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Server error: ${res.status}`);
      }

      const data = await res.json();
      setEmailData(data);
    } catch (e) {
      setEmailError(e.message || 'Email generation failed.');
    } finally {
      setLoadingEmail(false);
    }
  }, []);

  return {
    analysis, emailData,
    loadingAnalysis, loadingEmail,
    analysisError, emailError,
    analyze, generateEmail,
  };
}

function saveToHistory(analysis, jobDescription, company, title, platform) {
  if (typeof chrome === 'undefined' || !chrome.storage) return;

  const key = 'careersync_history';
  chrome.storage.local.get([key], (result) => {
    const history = result[key] || [];
    const entry = {
      id: Date.now(),
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      match_score: analysis.match_score,
      title: title || 'Job Title',
      company: company || 'Company',
      platform: platform || 'Web',
      jd_snippet: jobDescription.substring(0, 100),
    };
    const updated = [entry, ...history].slice(0, 20); // keep last 20
    chrome.storage.local.set({ [key]: updated });
  });
}

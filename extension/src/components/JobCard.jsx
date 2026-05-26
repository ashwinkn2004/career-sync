export default function JobCard({ jobData, loading }) {
  if (loading) {
    return (
      <div className="card">
        <div className="skeleton skeleton-line w-60" style={{ height: 16, marginBottom: 6 }} />
        <div className="skeleton skeleton-line w-80" style={{ height: 11 }} />
      </div>
    );
  }

  if (!jobData) return null;

  const openLink = (url) => {
    if (!url) return;
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const clickLinkedInApply = () => {
    if (typeof chrome === 'undefined' || !chrome.runtime) return;
    chrome.runtime.sendMessage({ type: 'CLICK_LINKEDIN_APPLY' });
  };

  const hasDirectApply = Boolean(jobData.applyUrl);
  const hasEasyApply = !hasDirectApply && Boolean(jobData.easyApply);
  const hasPostContact = !hasDirectApply && Boolean(jobData.posterProfileUrl);
  const hasSource = Boolean(jobData.postUrl || jobData.pageUrl);

  return (
    <div className="card fade-in">
      <div className="job-title">{jobData.title || 'Job Title Not Found'}</div>
      {jobData.company && <div className="job-company">Company: {jobData.company}</div>}
      {jobData.location && <div className="job-location">{jobData.location}</div>}

      {(hasDirectApply || hasEasyApply || hasPostContact || hasSource) && (
        <div className="job-actions">
          {hasDirectApply && (
            <button className="btn btn-primary btn-sm" onClick={() => openLink(jobData.applyUrl)} type="button">
              Apply
            </button>
          )}
          {hasEasyApply && (
            <button className="btn btn-primary btn-sm" onClick={clickLinkedInApply} type="button">
              Easy Apply
            </button>
          )}
          {hasPostContact && (
            <button className="btn btn-secondary btn-sm" onClick={() => openLink(jobData.posterProfileUrl)} type="button">
              Contact Poster
            </button>
          )}
          {hasSource && (
            <button className="btn btn-secondary btn-sm" onClick={() => openLink(jobData.postUrl || jobData.pageUrl)} type="button">
              Open Source
            </button>
          )}
        </div>
      )}
    </div>
  );
}

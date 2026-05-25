export default function JobCard({ jobData, loading, error }) {
  if (loading) {
    return (
      <div className="card">
        <div className="skeleton skeleton-line w-60" style={{ height: 16, marginBottom: 6 }} />
        <div className="skeleton skeleton-line w-80" style={{ height: 11 }} />
        <div className="skeleton skeleton-line w-60" style={{ height: 11 }} />
        <div style={{ marginTop: 8 }}>
          <div className="skeleton skeleton-line w-100" />
          <div className="skeleton skeleton-line w-100" />
          <div className="skeleton skeleton-line w-80" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="no-job-state">
          <div className="icon">🔍</div>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!jobData) return null;

  return (
    <div className="card fade-in">
      <div className="job-title">{jobData.title || 'Job Title Not Found'}</div>
      {jobData.company && <div className="job-company">🏢 {jobData.company}</div>}
      {jobData.location && <div className="job-location">📍 {jobData.location}</div>}
      {jobData.description && (
        <div className="job-description">{jobData.description}</div>
      )}
    </div>
  );
}

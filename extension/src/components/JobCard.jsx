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

  return (
    <div className="card fade-in">
      <div className="job-title">{jobData.title || 'Job Title Not Found'}</div>
      {jobData.company && <div className="job-company">🏢 {jobData.company}</div>}
    </div>
  );
}

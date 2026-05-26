const PLATFORM_LABELS = {
  LinkedIn:    { icon: '💼', label: 'LinkedIn' },
  Indeed:      { icon: '🔍', label: 'Indeed' },
  Naukri:      { icon: '🇮🇳', label: 'Naukri' },
  Internshala: { icon: '🎓', label: 'Internshala' },
  Wellfound:   { icon: '🚀', label: 'Wellfound' },
  Manual:      { icon: '📋', label: 'Manual' },
  Unknown:     { icon: '🌐', label: 'Unknown' },
};

export default function Header({ platform }) {
  const info = PLATFORM_LABELS[platform] || PLATFORM_LABELS.Unknown;
  const cls = platform?.toLowerCase() || 'unknown';

  return (
    <div className="header">
      <div className="header-brand">
        <div className="header-logo">⚡</div>
        <span className="header-title">CareerSync</span>
      </div>
      <div className={`platform-badge ${cls}`}>
        <span>{info.icon}</span>
        <span>{info.label}</span>
      </div>
    </div>
  );
}

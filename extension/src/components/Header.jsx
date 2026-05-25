const PLATFORM_ICONS = {
  LinkedIn: '💼',
  Indeed: '🔍',
  Naukri: '🇮🇳',
  Internshala: '🎓',
  Wellfound: '🚀',
  Unknown: '🌐',
};

export default function Header({ platform }) {
  const icon = PLATFORM_ICONS[platform] || '🌐';
  const cls = platform ? platform.toLowerCase() : 'unknown';

  return (
    <div className="header">
      <div className="header-brand">
        <div className="header-logo">⚡</div>
        <span className="header-title">CareerSync</span>
      </div>
      <div className={`platform-badge ${cls}`}>
        <span>{icon}</span>
        <span>{platform || 'No Page'}</span>
      </div>
    </div>
  );
}

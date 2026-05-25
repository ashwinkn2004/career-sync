export default function SkillTags({ matched = [], missing = [] }) {
  return (
    <div className="skills-section card fade-in">
      {matched.length > 0 && (
        <div className="skills-row">
          <div className="skills-label matched">✅ Matched Skills ({matched.length})</div>
          <div className="tags-wrap">
            {matched.map((skill) => (
              <span key={skill} className="tag matched">{skill}</span>
            ))}
          </div>
        </div>
      )}
      {matched.length > 0 && missing.length > 0 && <div className="divider" />}
      {missing.length > 0 && (
        <div className="skills-row">
          <div className="skills-label missing">❌ Missing Skills ({missing.length})</div>
          <div className="tags-wrap">
            {missing.map((skill) => (
              <span key={skill} className="tag missing">{skill}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ComingSoon({ title, description, preview }) {
  return (
    <div className="coming-soon card">
      <div className="coming-soon-body">
        <div className="coming-soon-badge">Preview · Under Construction</div>
        <h2>{title}</h2>
        <p>{description}</p>
        <div className="coming-soon-preview">{preview}</div>
      </div>
    </div>
  );
}

export function BidirPreview() {
  return (
    <svg viewBox="0 0 400 160" className="preview-svg">
      <rect x="0" y="20" width="400" height="60" fill="#171b24" stroke="#2d3340" />
      <rect x="0" y="80" width="400" height="60" fill="#171b24" stroke="#2d3340" />
      <line x1="0" y1="80" x2="400" y2="80" stroke="#f59e0b" strokeDasharray="8 6" strokeWidth="2" />
      <g fill="#00cec9">
        <rect x="30" y="40" width="18" height="12" rx="2" />
        <rect x="90" y="40" width="18" height="12" rx="2" />
        <rect x="180" y="40" width="18" height="12" rx="2" />
        <rect x="260" y="40" width="18" height="12" rx="2" />
        <rect x="320" y="40" width="18" height="12" rx="2" />
      </g>
      <g fill="#f472b6">
        <rect x="350" y="108" width="18" height="12" rx="2" />
        <rect x="280" y="108" width="18" height="12" rx="2" />
        <rect x="200" y="108" width="18" height="12" rx="2" />
        <rect x="120" y="108" width="18" height="12" rx="2" />
        <rect x="50" y="108" width="18" height="12" rx="2" />
      </g>
      <text x="368" y="52" fill="#00cec9" fontSize="12">→</text>
      <text x="20" y="120" fill="#f472b6" fontSize="12">←</text>
    </svg>
  );
}

export function CityPreview() {
  const roads = [60, 140, 220, 300];
  return (
    <svg viewBox="0 0 360 240" className="preview-svg">
      <rect x="0" y="0" width="360" height="240" fill="#0a0c10" />
      {roads.map((y) => (
        <rect key={`h${y}`} x="0" y={y - 12} width="360" height="24" fill="#171b24" />
      ))}
      {roads.map((x) => (
        <rect key={`v${x}`} x={x - 12} y="0" width="24" height="240" fill="#171b24" />
      ))}
      {roads.map((y) =>
        roads.map((x) => (
          <g key={`i${x}-${y}`}>
            <rect x={x - 12} y={y - 12} width="24" height="24" fill="#1f2430" />
            <circle cx={x} cy={y} r="3" fill="#22c55e" />
          </g>
        ))
      )}
      <g fill="#00cec9">
        <rect x="20" y="54" width="12" height="10" rx="1" />
        <rect x="140" y="54" width="12" height="10" rx="1" />
        <rect x="260" y="54" width="12" height="10" rx="1" />
        <rect x="80" y="134" width="12" height="10" rx="1" />
        <rect x="200" y="134" width="12" height="10" rx="1" />
      </g>
      <g fill="#f472b6">
        <rect x="55" y="20" width="10" height="12" rx="1" />
        <rect x="135" y="100" width="10" height="12" rx="1" />
        <rect x="215" y="180" width="10" height="12" rx="1" />
        <rect x="295" y="60" width="10" height="12" rx="1" />
      </g>
    </svg>
  );
}

interface BreakingItem {
  title: string
  source?: string
}

interface BreakingBannerProps {
  items: BreakingItem[]
}

export default function BreakingBanner({ items }: BreakingBannerProps) {
  if (!items.length) return null

  // Duplicate for seamless loop
  const doubled = [...items, ...items]

  return (
    <div className="breaking-bar">
      <span className="breaking-label">Breaking</span>
      <div style={{ overflow: 'hidden', flex: 1 }}>
        <div className="ticker-track">
          {doubled.map((item, i) => (
            <span key={i} className="ticker-item">
              <span>◆</span>
              {item.title}
              {item.source && (
                <span
                  style={{
                    opacity: 0.6,
                    fontSize: '0.6rem',
                    fontStyle: 'italic',
                  }}
                >
                  — {item.source}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

import type { CSSProperties } from 'react'

export function ProductFallback() {
  return (
    <div className="product-fallback" aria-hidden="true">
      <div className="bean-burst">
        {Array.from({ length: 12 }, (_, index) => (
          <i key={index} style={{ '--i': index } as CSSProperties} />
        ))}
      </div>
      <img className="product product-raw" src="/assets/first-crack-raw-jar.webp" alt="" />
      <img className="product product-jar" src="/assets/first-crack-roasted-jar-v2.webp" alt="" />
      <img className="product product-cup" src="/assets/first-crack-cup-v2.webp" alt="" />
      <div className="steam"><i /><i /><i /><i /><i /></div>
      <div className="bean-scatter">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} style={{ '--i': index } as CSSProperties} />
        ))}
      </div>
    </div>
  )
}

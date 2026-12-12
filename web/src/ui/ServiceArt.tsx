// Small looping mockups for the service cards: each one acts out what the service does.
// Pure HTML/CSS (styles in page.css, ".art-*"), so they cost nothing to load.
import { useEffect, useRef } from 'react'

// The shop mockup's item starts on the middle tile's "+" and lands in the cart: measure that offset
// (it depends on the card size) and hand it to the CSS animation.
function useFlyPath() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => {
      const cart = el.querySelector<HTMLElement>('.cart'), plus = el.querySelector<HTMLElement>('.tile.t1 .price i')
      if (!cart || !plus) return
      const c = cart.getBoundingClientRect(), p = plus.getBoundingClientRect()
      // the card may be scaled (phones): convert screen pixels back to layout pixels
      const k = cart.offsetWidth ? c.width / cart.offsetWidth : 1
      el.style.setProperty('--fx', `${((p.left + p.width / 2 - (c.left + c.width / 2)) / k).toFixed(1)}px`)
      el.style.setProperty('--fy', `${((p.top + p.height / 2 - (c.top + c.height / 2)) / k).toFixed(1)}px`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return root
}

export default function ServiceArt({ kind }: { kind: 'site' | 'shop' | 'app' | 'bot' }) {
  const shop = useFlyPath()
  if (kind === 'site')
    return (
      <div className="art art-site" aria-hidden="true">
        <div className="bw">
          <div className="bw-bar"><i /><i /><i /><span /></div>
          <div className="bw-body">
            <div className="sk sk-h" /><div className="sk" /><div className="sk sk-s" />
            <div className="bw-btn">ثبت سفارش<svg className="ptr" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.5L9.5 19z" /></svg></div>
            <div className="bw-grid"><b /><b /><b /></div>
          </div>
        </div>
        <span className="toast">✓ سفارش ثبت شد</span>
      </div>
    )
  if (kind === 'shop')
    return (
      <div className="art art-shop" ref={shop} aria-hidden="true">
        <div className="cart"><svg viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20h.01M18 20h.01" /></svg><em><span>۲</span><span>۳</span></em><span className="fly" /></div>
        <div className="tiles">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`tile t${i}`}><div className="pic" /><div className="sk" /><div className="price"><b /><i>+</i></div></div>
          ))}
        </div>
      </div>
    )
  if (kind === 'app')
    return (
      <div className="art art-app" aria-hidden="true">
        <div className="phone">
          <div className="notch" />
          <div className="note"><i>✓</i><div><b>نوبت جدید ثبت شد</b><small>شنبه، ساعت ۱۰:۳۰</small></div></div>
          <div className="rows">{[0, 1, 2, 3].map((i) => <div key={i} className="row-i"><i /><div className="sk" /></div>)}</div>
        </div>
      </div>
    )
  return (
    <div className="art art-bot" aria-hidden="true">
      <div className="chat">
        <div className="bub me b1">سفارشم کجاست؟</div>
        <div className="bub bot typing b2"><i /><i /><i /></div>
        <div className="bub bot b3">ارسال شد 🚚 کد رهگیری: ۴۸۲۱</div>
        <div className="bub me b4">ممنون، چه سریع! 🙏</div>
      </div>
    </div>
  )
}

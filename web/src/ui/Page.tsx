import { Fragment, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { CONTACT } from '../data/tour'
import { WORK_COUNT } from '../data/works'
import { HERO, FACTS, FAQ, MARQUEE, NEEDS, PROCESS, SERVICES, SHOWCASE, fa, telegramFor, telegramHref } from '../data/site'
import ServiceArt from './ServiceArt'
import { Safe3D } from './Safe3D'

const LaptopShowcase = lazy(() => import('../scene/LaptopShowcase'))
const StickerHero = lazy(() => import('../scene/StickerHero'))
import Logo from './Logo'

const StickerCloud = lazy(() => import('../scene/StickerCloud'))

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches
const compactScreen = () => window.matchMedia('(max-width: 700px), (pointer: coarse)').matches

// Smooth wheel scrolling (Lenis), driven by GSAP's ticker so ScrollTrigger stays in step.
// Touch keeps the native scroll. Every scroll-to in the page goes through scrollToY.
let lenis: Lenis | null = null
function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.2 })
  else window.scrollTo({ top: y, behavior: reducedMotion() ? 'auto' : 'smooth' })
}

// True once the element comes within `margin` of the screen (and stays true): heavy parts mount then.
function useNear(ref: RefObject<HTMLElement>, margin = '150px') {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true) }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin, near])
  return near
}

// True while the element is on (or near) the screen: the 3D canvases only render then.
function useInView(ref: RefObject<HTMLElement>, margin = '200px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin])
  return inView
}

// Splits a heading into word masks for the rise-in animation. Lines are separated by "|".
function Split({ text }: { text: string }) {
  return (
    <>
      {text.split('|').map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.trim().split(/\s+/).map((word, j) => (
            <Fragment key={j}>
              {j > 0 && ' '}
              <span className={i > 0 ? 'wd l2' : 'wd'}><span>{word}</span></span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </>
  )
}

const Arrow = () => <svg className="i ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
const External = () => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7 7 17M8 7h9v9" /></svg>

function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  scrollToY(el.getBoundingClientRect().top + window.scrollY - 70)
}

export default function Page({ onFullResume }: { onFullResume: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const showRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLDivElement>(null)
  const showInView = useInView(showRef)
  const ctaInView = useInView(ctaRef)
  const showNear = useNear(showRef)
  const ctaNear = useNear(ctaRef)
  const heroProgress = useRef(0)
  const [heroActive, setHeroActive] = useState(true)
  const [work, setWork] = useState(0)
  const [solidNav, setSolidNav] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact] = useState(compactScreen)
  // tablets and small laptops get the calm two-band sticker layout too
  const [heroBands] = useState(() => window.matchMedia('(max-width: 1100px), (pointer: coarse)').matches)
  const [needs, setNeeds] = useState<string[]>([])
  const [procStep, setProcStep] = useState(0)
  const toggleNeed = (n: string) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]))
  const project = SHOWCASE[work]
  // Showcase: pinned while you scroll; each project's halo fills with the scroll, then the laptop
  // turns to the next one. A hint tells first-time visitors to keep scrolling.
  const showST = useRef<ScrollTrigger | null>(null)
  const [hintOn, setHintOn] = useState(false)
  const pickWork = useCallback((i: number) => {
    const st = showST.current
    if (!st) { setWork(i); return }
    scrollToY(st.start + ((i + 0.55) / SHOWCASE.length) * (st.end - st.start))
  }, [])

  useEffect(() => {
    const onScroll = () => setSolidNav(window.scrollY > 30)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    if (menuOpen) lenis?.stop()
    else lenis?.start()
  }, [menuOpen])

  // Hero: scrolling away sends the stickers flying; off screen, their canvas stops rendering.
  useLayoutEffect(() => {
    const st = ScrollTrigger.create({
      trigger: '#top',
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => { heroProgress.current = self.progress },
      onToggle: (self) => setHeroActive(self.isActive),
    })
    const list = document.querySelector<HTMLElement>('.show-list')
    const show = ScrollTrigger.create({
      trigger: '.show',
      start: 'top top',
      end: () => '+=' + window.innerHeight * 0.42 * SHOWCASE.length,
      pin: '.show-pin',
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onToggle: (self) => setHintOn(self.isActive),
      onUpdate: (self) => {
        const pos = Math.min(SHOWCASE.length - 0.0001, self.progress * SHOWCASE.length)
        const i = Math.floor(pos)
        setWork(i)
        list?.style.setProperty('--p', String(Math.min(1, (pos - i) * 1.15)))
        setHintOn(self.isActive && self.progress < 0.93)
      },
    })
    showST.current = show
    return () => { st.kill(); show.kill(); showST.current = null }
  }, [])

  // Caption under the ring animates in whenever the front project changes.
  useEffect(() => {
    if (reducedMotion()) return
    gsap.fromTo('.show-info .sw', { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out', overwrite: true })
  }, [work])

  // The preloader (in index.html) lifts once the fonts are in, so nothing shows in a fallback font.
  useEffect(() => {
    const minShow = new Promise((r) => setTimeout(r, 600))
    Promise.all([document.fonts?.ready ?? Promise.resolve(), minShow]).then(() => {
      window.dispatchEvent(new Event('app-ready'))
      ScrollTrigger.refresh()
    })
  }, [])

  // Smooth wheel scrolling.
  useEffect(() => {
    if (reducedMotion() || !finePointer()) return
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true })
    lenis = l
    l.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => l.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(raf); l.destroy(); lenis = null }
  }, [])

  // Everything else that moves.
  useLayoutEffect(() => {
    if (reducedMotion()) return
    const ctx = gsap.context(() => {
      // (the headline's entrance is plain CSS, so it shows even when the main thread is busy)
      gsap.to('.hero-center', { yPercent: -30, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true } })

      // marquee follows scroll speed and direction
      const loop = gsap.to('.mq-track', { xPercent: -50, ease: 'none', duration: 30, repeat: -1 })
      loop.totalTime(loop.duration() * 40)
      ScrollTrigger.create({
        onUpdate: (self) => {
          const dir = self.direction, ts = dir * Math.min(5, 1 + Math.abs(self.getVelocity()) / 300)
          gsap.timeline({ overwrite: true }).to(loop, { timeScale: ts, duration: 0.15 }).to(loop, { timeScale: dir, duration: 1.2, ease: 'power2.out' })
        },
      })

      gsap.utils.toArray<HTMLElement>('.h2').forEach((h) =>
        gsap.from(h.querySelectorAll('.wd > span'), { yPercent: 115, duration: 1, stagger: 0.05, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } })
      )
      gsap.utils.toArray<HTMLElement>('.kicker, .lead').forEach((el) =>
        gsap.from(el, { y: 24, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
      )

      // the laptop rises in as the showcase arrives
      gsap.from('.show-stage', { y: 100, scale: 0.9, autoAlpha: 0, duration: 1.3, ease: 'power4.out', scrollTrigger: { trigger: '.show', start: 'top 80%' } })
      gsap.from('.show-list li', { x: 40, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.show', start: 'top 70%' } })

      // services: each card pins under the nav and the one below slides over it; the covered card sinks back
      const cards = gsap.utils.toArray<HTMLElement>('.scard')
      cards.forEach((card, i) => {
        gsap.from(card.querySelector('.scard-art'), { y: 60, autoAlpha: 0, scale: 0.94, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 85%' } })
        const next = cards[i + 1]
        if (next) gsap.fromTo(card, { scale: 1, filter: 'brightness(1)' }, { scale: 0.92, filter: 'brightness(0.88)', ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true } })
      })

      // process: the section holds still while its line fills and the steps light up one by one,
      // then the page moves on (if it is taller than the screen, it just plays while scrolling)
      const proc = document.querySelector<HTMLElement>('#process')
      const fits = !!proc && proc.offsetHeight < window.innerHeight - 70
      const ptl = gsap.timeline({
        scrollTrigger: {
          trigger: proc, start: fits ? 'center 52%' : 'top 75%', end: fits ? '+=' + Math.round(window.innerHeight * 1.1) : 'bottom 60%',
          pin: fits, scrub: 0.6, anticipatePin: 1,
          onUpdate: (self) => setProcStep(Math.min(PROCESS.length - 1, Math.floor(self.progress * PROCESS.length * 0.999))),
        },
      })
      ptl.fromTo('.track-bar i', { scaleX: 0.04 }, { scaleX: 1, ease: 'none' })
      gsap.from('.track', { y: 60, rotation: -2, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.track', start: 'top 88%' } })
      gsap.from('.quote', { y: 80, rotation: (i: number) => (i ? 3 : -3), autoAlpha: 0, duration: 1.1, stagger: 0.15, ease: 'power4.out', scrollTrigger: { trigger: '.quotes', start: 'top 85%' } })
      gsap.utils.toArray<HTMLElement>('.quote').forEach((q, i) =>
        gsap.fromTo(q, { rotation: i ? 4 : -4, y: i ? 60 : 20 }, { rotation: i ? -1.5 : 1.5, y: i ? -20 : 0, ease: 'none', scrollTrigger: { trigger: '.quotes', start: 'top bottom', end: 'bottom top', scrub: true } })
      )
      gsap.from('.faq details', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.faq', start: 'top 85%' } })
      gsap.utils.toArray<HTMLDetailsElement>('.faq details').forEach((d) => {
        const sum = d.querySelector('summary')!, body = d.querySelector('p')!
        sum.addEventListener('click', (e) => {
          e.preventDefault()
          if (d.open) gsap.to(body, { height: 0, autoAlpha: 0, duration: 0.35, ease: 'power2.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'all' }) } })
          else { d.open = true; gsap.fromTo(body, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.45, ease: 'power3.out', clearProps: 'height' }) }
        })
      })
      gsap.fromTo('.cta-card', { scale: 0.92, borderRadius: '80px' }, { scale: 1, borderRadius: '40px', ease: 'none', scrollTrigger: { trigger: '.cta-card', start: 'top bottom', end: 'top 40%', scrub: true } })
      gsap.from('.bigname', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 90%', end: 'bottom bottom', scrub: true } })

      if (finePointer()) {
        gsap.utils.toArray<HTMLElement>('.mgn').forEach((b) => {
          const qx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), qy = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' })
          b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.2); qy((e.clientY - r.top - r.height / 2) * 0.3) })
          b.addEventListener('pointerleave', () => { qx(0); qy(0) })
        })
        const cur = document.querySelector<HTMLElement>('.cur')
        if (cur) {
          const cx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' })
          window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY) })
          document.addEventListener('pointerover', (e) => {
            const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cur]')
            cur.classList.toggle('big', !!t)
            if (t) cur.querySelector('span')!.textContent = t.dataset.cur || ''
          })
        }
      }
    }, root)
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    document.fonts?.ready.then(refresh)
    return () => { ctx.revert(); window.removeEventListener('load', refresh) }
  }, [])

  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setMenuOpen(false); scrollToId(id) }
  const NAV = [['work', 'نمونه‌کارها'], ['services', 'خدمات'], ['process', 'روند کار'], ['faq', 'سؤال‌ها'], ['contact', 'تماس']]

  return (
    <div className="page" ref={root}>
      <div className="cur" aria-hidden="true"><span /></div>

      <nav className={`nav wrap${solidNav ? ' solid' : ''}`} aria-label="منوی اصلی">
        <a className="logo" href="#top" onClick={(e) => { e.preventDefault(); scrollToY(0) }}><Logo /><span>امیر ظفری</span></a>
        <div className="links">{NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={go(id)}>{label}</a>)}</div>
        <div className="navr">
          <button className="btn btn-line sm" type="button" onClick={onFullResume}>رزومه کامل</button>
          <a className="btn btn-ink sm mgn" href={telegramHref} target="_blank" rel="noreferrer">پیام در تلگرام</a>
          <button className="icon-btn menu-btn" type="button" aria-label="منو" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h10" />}</svg>
          </button>
        </div>
      </nav>
      <div className={`mnav${menuOpen ? ' on' : ''}`} data-lenis-prevent>
        {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={go(id)}>{label}<Arrow /></a>)}
        <button className="mnav-cv" type="button" onClick={() => { setMenuOpen(false); onFullResume() }}>رزومه کامل</button>
        <a className="call" href={telegramHref} target="_blank" rel="noreferrer">پیام در تلگرام</a>
      </div>

      {/* ---------- HERO: the stickers, floating in 3D around the headline ---------- */}
      <section className="hero" id="top">
        <Suspense fallback={null}><StickerHero active={heroActive} compact={heroBands} progress={heroProgress} /></Suspense>
        <div className="hero-center">
          <span className="eyebrow"><i />{HERO.eyebrow}</span>
          <h1 className="htitle">{HERO.title}</h1>
          <p className="hlead">{HERO.text}</p>
          <div className="facts">{FACTS.map((f) => <span key={f}>{f}</span>)}</div>
          <div className="row">
            <a className="btn btn-accent big mgn" href={telegramHref} target="_blank" rel="noreferrer">ایده‌تان را بگویید<Arrow /></a>
            <a className="btn btn-glass big" href="#work" onClick={go('work')}>دیدن نمونه‌کارها</a>
          </div>
        </div>
      </section>

      <main className="content">
        <div className="mq" aria-hidden="true"><div className="mq-track">{[0, 1, 2, 3].map((k) => <Fragment key={k}>{MARQUEE.map((m) => <span key={m + k}>{m}</span>)}</Fragment>)}</div></div>

        {/* ---------- WORK: one 3D laptop, one project at a time ---------- */}
        <section className="show" id="work" ref={showRef}>
          <div className="show-pin">
            <div className={`show-hint${hintOn ? ' on' : ''}`} aria-hidden="true">
              <span className="mouse"><i /></span><span className="swipe"><i /><i /></span>
              <b>{compact ? 'برای دیدن پروژه‌ی بعدی، صفحه را بالا بکشید' : 'برای دیدن پروژه‌ی بعدی اسکرول کنید'}</b>
            </div>
            <div className="wrap show-grid">
              <div className="show-text">
                <span className="kicker">نمونه‌کارهای منتخب</span>
                <h2 className="h2"><Split text="پروژه‌هایی که|همین حالا کار می‌کنند." /></h2>
                <ol className="show-list">
                  {SHOWCASE.map((p, i) => (
                    <li key={p.name}>
                      <button type="button" className={i === work ? 'on' : ''} aria-current={i === work} onClick={() => pickWork(i)}>
                        <span className="fill" aria-hidden="true" /><span className="n">{fa(i + 1)}</span><span className="nm">{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="show-info" aria-live="polite">
                  <h3 className="sw show-name">{project.name}</h3>
                  <p className="sw">{project.kind}</p>
                  <div className="sw tags">{project.tags.map((t) => <span key={t}>{t}</span>)}</div>
                  <div className="sw show-acts">
                    <a className="btn btn-accent mgn" href={project.href} target="_blank" rel="noreferrer"><span className="url">دیدن <bdi dir="ltr">{project.url}</bdi></span><span className="m-only">دیدن سایت</span><External /></a>
                    <button className="btn btn-line" type="button" onClick={onFullResume}>همه‌ی {fa(WORK_COUNT)} پروژه<Arrow /></button>
                  </div>
                </div>
              </div>
              <div className="show-stage" data-cur="ببین" onClick={() => window.open(project.href, '_blank', 'noopener')}>
                <div className="show-glow" aria-hidden="true" />
                {showNear ? (
                  <Safe3D fallback={<img key={project.image} className="show-fallback" src={project.image} alt={project.name} />}>
                    <LaptopShowcase images={SHOWCASE.map((p) => p.image)} index={work} active={showInView} lowPower={compact} />
                  </Safe3D>
                ) : <img key={project.image} className="show-fallback" src={project.image} alt={project.name} loading="lazy" />}
                <div className="show-floor" aria-hidden="true" />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- SERVICES ---------- */}
        <section className="sec wrap" id="services">
          <div className="head"><div><span className="kicker">چه کاری برایتان انجام می‌دهم؟</span><h2 className="h2"><Split text="از ویترین آنلاین|تا خودکار کردن کارها." /></h2></div></div>
          <div className="scards">
            {SERVICES.map((sv, i) => (
              <article key={sv.title} className={`scard c${i}`} style={{ '--i': i } as React.CSSProperties}>
                <div className="scard-text">
                  <span className="scard-n">{fa(i + 1).padStart(2, '۰')}</span>
                  <h3>{sv.title}</h3>
                  <p>{sv.text}</p>
                  <div className="scard-tags">{sv.tags.map((t) => <span key={t}>{t}</span>)}</div>
                </div>
                <div className="scard-art"><ServiceArt kind={sv.icon} /></div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- PROCESS ---------- */}
        <section className="sec dark" id="process">
          <div className="wrap proc">
            <div className="proc-head">
              <span className="kicker">کار با من چطور است؟</span>
              <h2 className="h2"><Split text="مثل پیگیری یک سفارش،|شفاف و لحظه‌به‌لحظه." /></h2>
              <p className="lead">هر مرحله را همان لحظه می‌بینید؛ تا دمو را نپسندید، ساخت شروع نمی‌شود.</p>
            </div>
            <div className="track" aria-label="مراحل کار">
              <div className="track-top">
                <span className="track-id"><Logo size={30} /><span><small>پیگیری پروژه</small><b>سایت شما</b></span></span>
                <span key={procStep} className={`track-status s${procStep}`}><i />{PROCESS[procStep].status}</span>
              </div>
              <div className="track-bar" aria-hidden="true"><i /></div>
              <ol className="track-steps">
                {PROCESS.map((p, i) => (
                  <li key={p.title} className={`tst${i < procStep ? ' done' : i === procStep ? ' now' : ''}`}>
                    <span className="tic" aria-hidden="true">{i < procStep ? <svg viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7" /></svg> : fa(i + 1)}</span>
                    <span className="tx"><b>{p.title}</b><small>{p.text}</small></span>
                  </li>
                ))}
              </ol>
              <div className="track-msg"><Logo size={26} /><p key={procStep}>{PROCESS[procStep].msg}</p></div>
            </div>
          </div>
        </section>

        {/* ---------- QUOTES + FAQ ---------- */}
        <section className="sec wrap" id="faq">
          <div className="head"><div><span className="kicker">نظر مشتری‌ها</span><h2 className="h2"><Split text="کار من را|از مشتری‌هایم بپرسید." /></h2></div></div>
          <div className="quotes">
            <figure className="quote"><span className="qm" aria-hidden="true">”</span><blockquote>در سریع‌ترین حالت ممکن سایت من را آماده کرد و خیلی سریع اولین سفارش را گرفتم.</blockquote><figcaption>حاجی پیر فرخانی</figcaption></figure>
            <figure className="quote dk"><span className="qm" aria-hidden="true">”</span><blockquote>پروژه را در اسرع وقت تحویل دادند. پروژه‌های بعدی را هم با ایشان جلو می‌برم.</blockquote><figcaption>دکتر امیرحسین جمالپور</figcaption></figure>
          </div>
          <div className="faq">
            <h3 className="faq-h">سؤال‌های پرتکرار</h3>
            {FAQ.map((f) => <details key={f.q}><summary>{f.q}<span aria-hidden="true">+</span></summary><p>{f.a}</p></details>)}
          </div>
        </section>

        {/* ---------- CONTACT with floating 3D stickers ---------- */}
        <section className="sec wrap" id="contact" style={{ paddingTop: 0 }}>
          <div className="cta-card" ref={ctaRef}>
            {ctaNear && <Safe3D><StickerCloud active={ctaInView} compact={compact} /></Safe3D>}
            <div className="cta-inner">
              <span className="kicker">بیایید شروع کنیم</span>
              <h2 className="h2"><Split text="یک پیام|کافی است." /></h2>
              <p className="lead">انتخاب کنید چه می‌خواهید و پیام را بفرستید؛ راه پیشنهادی، زمان و قیمت دقیق را می‌گویم.</p>
              <div className="needs" role="group" aria-label="چه چیزی لازم دارید؟">
                <span className="needs-h">چه چیزی لازم دارید؟</span>
                {NEEDS.map((n) => (
                  <button key={n} type="button" className={needs.includes(n) ? 'on' : ''} aria-pressed={needs.includes(n)} onClick={() => toggleNeed(n)}>{n}</button>
                ))}
              </div>
              <div className="row">
                <a className="btn btn-white big mgn" href={telegramFor(needs)} target="_blank" rel="noreferrer">{needs.length ? `ارسال ${fa(needs.length)} مورد در تلگرام` : 'پیام در تلگرام'}<Arrow /></a>
                <a className="btn btn-line big" href={`tel:${CONTACT.phone}`}><bdi dir="ltr">{CONTACT.phoneLabel}</bdi></a>
                <a className="btn btn-line big" href={`mailto:${CONTACT.email}`}>ایمیل</a>
              </div>
            </div>
          </div>
        </section>

        <footer className="foot">
          <div className="wrap foot-row">
            <span>امیر حسین ظفری · مشهد</span>
            <span className="foot-links">
              <button type="button" onClick={onFullResume}>رزومه کامل</button>
              <a href={`https://github.com/${CONTACT.github}`} target="_blank" rel="noreferrer">گیت‌هاب</a>
              <a href={`https://t.me/${CONTACT.telegram}`} target="_blank" rel="noreferrer">تلگرام</a>
            </span>
          </div>
          <div className="bigname" aria-hidden="true">امیر ظفری</div>
        </footer>
      </main>
    </div>
  )
}

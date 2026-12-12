import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CONTACT } from '../data/tour'
import { WORKS, WORK_COUNT } from '../data/works'
import Logo from './Logo'

const SKILLS = ['WordPress', 'Elementor', 'PHP', 'Laravel', 'Python', 'n8n', 'Java / Android', 'JavaScript']
const fa = (n: number) => n.toLocaleString('fa-IR')

const Ic = ({ d }: { d: string }) => (
  <svg className="rp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
)
const MAIL = 'M4 6h16v12H4zM4 7l8 6 8-6'
const SEND = 'M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l4-4'
const PHONE = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'
const CODE = 'M9 18l-6-6 6-6M15 6l6 6-6 6'

// The full résumé: a light sheet with the essentials up top and every project grouped below,
// each group folded so the list never floods the screen.
export function ResumePreview({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button className="rp-backdrop" aria-label="بستن" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="rp" data-lenis-prevent role="dialog" aria-modal="true" aria-label="رزومه کامل" initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
            <header className="rp-head">
              <Logo size={52} />
              <div>
                <h2>امیر حسین ظفری</h2>
                <p>توسعه‌دهنده‌ی وب · وردپرس، لاراول و اتوماسیون با هوش مصنوعی</p>
              </div>
              <button className="rp-close" onClick={onClose} aria-label="بستن"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
            </header>

            <div className="rp-body">
              <div className="rp-cards">
                <div className="rp-card">
                  <span className="rp-lab">تحصیلات</span>
                  <b>کارشناسی مهندسی نرم‌افزار</b>
                  <small>دانشگاه غیرانتفاعی توس</small>
                </div>
                <div className="rp-card">
                  <span className="rp-lab">سابقه</span>
                  <b>از ۱۳۹۵، +{fa(Math.floor(WORK_COUNT / 10) * 10)} پروژه</b>
                  <small>مشهد، ایران</small>
                </div>
              </div>

              <div className="rp-contact">
                <a href={`https://t.me/${CONTACT.telegram}`} target="_blank" rel="noreferrer"><Ic d={SEND} /><span dir="ltr">@{CONTACT.telegram}</span></a>
                <a href={`tel:${CONTACT.phone}`}><Ic d={PHONE} /><bdi dir="ltr">{CONTACT.phoneLabel}</bdi></a>
                <a href={`mailto:${CONTACT.email}`}><Ic d={MAIL} /><span dir="ltr">{CONTACT.email}</span></a>
                <a href={`https://github.com/${CONTACT.github}`} target="_blank" rel="noreferrer"><Ic d={CODE} /><span dir="ltr">github.com/{CONTACT.github}</span></a>
              </div>

              <section className="rp-sec" aria-label="مهارت‌ها">
                <h3>مهارت‌ها</h3>
                <div className="rp-skills">{SKILLS.map((skill) => <span key={skill} dir="ltr">{skill}</span>)}</div>
              </section>

              <section className="rp-sec" aria-label="همه‌ی پروژه‌ها">
                <h3>همه‌ی پروژه‌ها <small>{fa(WORK_COUNT)}</small></h3>
                {WORKS.sections.map((section, i) => (
                  <details key={section.id} className="rp-group" open={i === 0}>
                    <summary><bdi>{section.title}</bdi><span className="rp-count">{fa(section.items.length)}</span><svg className="rp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
                    <ul>
                      {section.items.map((item) => (
                        <li key={item.name}>
                          {item.link
                            ? <a href={item.link} target="_blank" rel="noreferrer"><span>{item.name}</span>{item.meta && <small>{item.meta}</small>}<svg className="rp-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7 7 17M8 7h9v9" /></svg></a>
                            : <div><span>{item.name}</span>{item.meta && <small>{item.meta}</small>}</div>}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

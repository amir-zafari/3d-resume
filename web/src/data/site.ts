// Content for the scrolling page (ui/Page.tsx). Facts come from data/tour.ts and data/works.ts,
// which keep their own roles: the 3D camera shots and the full résumé list.
import { CONTACT } from './tour'
import { WORK_COUNT } from './works'

const base = import.meta.env.BASE_URL
export const img = (name: string) => `${base}work/${name}.webp`
export const fa = (n: number) => n.toLocaleString('fa-IR')
export const PROJECTS_ROUNDED = Math.floor(WORK_COUNT / 10) * 10

export const telegramHref = `https://t.me/${CONTACT.telegram}?text=${encodeURIComponent(CONTACT.telegramGreeting)}`

// The contact card lets visitors tick what they need; the list goes into the Telegram message.
export const NEEDS = ['سایت شرکتی', 'فروشگاه اینترنتی', 'پنل مدیریت', 'اپ اندروید', 'ربات تلگرام', 'هنوز نمی‌دانم']
export function telegramFor(needs: string[]) {
  if (!needs.length) return telegramHref
  const text = CONTACT.telegramGreeting.replace(/موضوع پروژه: ?$/, `چیزی که لازم دارم: ${needs.join('، ')}\nتوضیح: `)
  return `https://t.me/${CONTACT.telegram}?text=${encodeURIComponent(text)}`
}

// Hero copy.
export const HERO = {
  eyebrow: 'سلام، من امیرم · برنامه‌نویس وب در مشهد',
  title: 'هر چه برای آنلاین شدن کسب‌وکارتان لازم است، اینجاست.',
  text: 'فروشگاه اینترنتی، سایت شرکتی، پنل مدیریت و ربات تلگرام. قبل از شروع، دموی کار را می‌بینید؛ بعد می‌سازیم.',
}

export const FACTS = [`+${fa(PROJECTS_ROUNDED)} پروژه‌ی تحویل‌شده`, 'فعال از ۱۳۹۵', 'سایت سبک در کمتر از یک هفته']

export interface Featured {
  name: string
  kind: string
  tags: string[]
  image: string
  href: string
  url: string
}

// Fresh screenshots of live sites, taken for this page.
export const FEATURED: Featured[] = [
  { name: 'فروشگاه بارسلون', kind: 'سایت و فروشگاه اینترنتی کالای دیجیتال', tags: ['وردپرس', 'فروشگاه'], image: img('barcelon'), href: 'https://barcelon-group.ir/', url: 'barcelon-group.ir' },
  { name: 'گالری آرتیفکس', kind: 'فروش طلا و طراحی جواهر با هوش مصنوعی · در حال توسعه', tags: ['فروشگاه', 'هوش مصنوعی'], image: img('artifex'), href: 'https://gallery-artifex.ir/', url: 'gallery-artifex.ir' },
  { name: 'پنل خدمات پس از فروش بارسلون', kind: 'پذیرش دستگاه، ارجاع به تعمیرکار و پیگیری وضعیت سفارش', tags: ['لاراول', 'پنل سازمانی'], image: img('service'), href: 'https://service.barcelon-group.ir/auth', url: 'service.barcelon-group.ir' },
  { name: 'مرکز مستندات بارسلون سرویس', kind: 'راهنمای کامل سامانه‌ی خدمات پس از فروش، با تصویر و ویدیو', tags: ['مستندات', 'آموزش'], image: img('docservice'), href: 'https://docservice.barcelon-group.ir/', url: 'docservice.barcelon-group.ir' },
  { name: 'سامانه‌ی مدیریت مطب دکتر کمندی', kind: 'نوبت‌ها، پرونده‌ی مراجعین، پرسنل و انبار · در حال توسعه', tags: ['پنل', 'پزشکی'], image: img('drkamandi'), href: 'https://drkamandi.ir/', url: 'drkamandi.ir' },
  { name: 'استیرومکس', kind: 'سایت شرکتی تولید، فروش و برش ورق', tags: ['وردپرس', 'شرکتی'], image: img('estiromex'), href: 'https://estiromex.ir/', url: 'estiromex.ir' },
  { name: 'نمایشگاه بین‌المللی مشهد', kind: 'تغییرات و توسعه‌ی سایت', tags: ['وردپرس'], image: img('expo'), href: 'https://expo.ir/', url: 'expo.ir' },
]

export const SERVICES = [
  { title: 'سایت و پنل مدیریت', text: 'سایتی که مشتری به آن اعتماد کند، و پنلی برای نوبت‌ها، سفارش‌ها و پرونده‌ها.', icon: 'site', tags: ['شرکتی و شخصی', 'پنل نوبت و سفارش', 'مناسب گوشی'] },
  { title: 'فروشگاه اینترنتی', text: 'سفارش و پرداخت آنلاین، حتی وقتی مغازه بسته است؛ محصولات را خودتان مدیریت می‌کنید.', icon: 'shop', tags: ['درگاه پرداخت', 'مدیریت موجودی', 'ووکامرس'] },
  { title: 'اپلیکیشن اندروید', text: 'اپ اختصاصی برای مشتری‌ها یا کارمندانتان، آماده‌ی انتشار در کافه‌بازار.', icon: 'app', tags: ['اندروید', 'کافه‌بازار', 'اتصال به سایت'] },
  { title: 'ربات و اتوماسیون', text: 'جواب پیام‌ها، ثبت سفارش و گزارش‌های تکراری را به ربات بسپارید.', icon: 'bot', tags: ['ربات تلگرام', 'n8n', 'هوش مصنوعی'] },
] as const

// The process, shown as a project being tracked (like the order tracking in the panels I build):
// `status` is the badge on the card, `msg` the note I send at that stage.
export const PROCESS = [
  { title: 'گفتگو', text: 'می‌گویید چه می‌خواهید؛ ساده‌ترین و کم‌هزینه‌ترین راه را پیشنهاد می‌دهم.', status: 'در حال گفتگو', msg: 'ایده‌تان را شنیدم؛ ساده‌ترین راهش را برایتان نوشتم.' },
  { title: 'دمو', text: 'قبل از شروع، نمونه‌ی اولیه را می‌بینید و نظرتان را می‌گویید.', status: 'دمو آماده است', msg: 'دمو آماده است 👀 ببینید و هر تغییری خواستید بگویید.' },
  { title: 'ساخت', text: 'سایت سبک کمتر از یک هفته، پروژه‌ی بزرگ‌تر حدود یک ماه؛ در طول کار در جریان هستید.', status: 'در حال ساخت', msg: 'صفحه‌ها یکی‌یکی آماده می‌شوند و در جریان کار هستید.' },
  { title: 'تحویل و پشتیبانی', text: 'آموزش کار با سایت، هاست و ۱ تا ۳ ماه پشتیبانی رایگان.', status: 'تحویل شد', msg: 'سایت‌تان آنلاین شد 🎉 آموزش و پشتیبانی هم با من.' },
]

export const FAQ = [
  { q: 'ساخت سایت چقدر طول می‌کشد؟', a: 'سایت‌های سبک معمولاً کمتر از یک هفته و پروژه‌های بزرگ‌تر حدود یک ماه. زمان دقیق را قبل از شروع می‌گویم.' },
  { q: 'هنوز دقیقاً نمی‌دانم چه می‌خواهم.', a: 'مشکلی نیست. کسب‌وکارتان را تعریف کنید؛ چند راه پیشنهاد می‌دهم و قبل از شروع، دموی کار را می‌بینید.' },
  { q: 'بعد از تحویل، خودم می‌توانم سایت را مدیریت کنم؟', a: 'بله. کار با پنل را آموزش می‌دهم، هاست را آماده می‌کنم و ۱ تا ۳ ماه پشتیبانی رایگان دارید.' },
  { q: 'قیمت چقدر است؟', a: 'به اندازه و امکانات پروژه بستگی دارد. در یک پیام بگویید چه می‌خواهید؛ قیمت و زمان تحویل را قبل از شروع، دقیق می‌گویم.' },
]

export const MARQUEE = ['طراحی سایت', 'فروشگاه اینترنتی', 'وردپرس', 'لاراول', 'اپ اندروید', 'ربات تلگرام', 'اتوماسیون n8n', 'هوش مصنوعی']


// The laptop showcase: the five strongest projects, all shown in the same frame.
export const SHOWCASE = FEATURED

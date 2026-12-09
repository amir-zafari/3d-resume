// The site's chat assistant talks to a self-hosted FreeLLMAPI server
// (github.com/tashfeenahmed/freellmapi): the real provider keys (Gemini) stay
// encrypted inside that server and are never exposed here. The key below is a
// *client profile* key (sk-cp-…) created on the dashboard's Profiles page — it
// only unlocks the assistant persona whose prompt the server enforces ahead of
// anything this page sends, it works only on /v1 inference routes, and it can
// be revoked from the dashboard at any time. See web/CHAT-DEPLOY.md before
// going live (CORS origins, rate limits, monthly caps).
export const CHAT_ENDPOINT = 'https://llm.server.s14.vipbotdomain.top/v1/chat/completions'

// Paste the client-profile key here (dashboard → Profiles → Add). Until then
// the widget opens in fallback mode and only points visitors to Telegram.
// Live since 2026-12-09: a client-profile key («دستیار سایت 3d-resume», id 7)
// created through the dashboard API. Its persona prompt is enforced server-side
// (injected ahead of anything this page sends) and it can be revoked or rotated
// from the dashboard at any time (see web/CHAT-DEPLOY.md, مرحله ۲).
export const CHAT_KEY = 'sk-cp-e5c9b6295920efe99c458dc98f7d3ebb5db1417d14e77673'

// Pinned after live-testing the server's pool on 2026-12-09: the newest flashes
// (3.7/3.8) were returning Google 503 "high demand", and auto:fast sometimes
// picked a prompt-classifier model. gemini-3.1-flash-lite answered in ~1.4s
// with clean Persian. Alternatives in the pool: gemini-3.5-flash,
// gemini-flash-lite, gemini-2.5-flash-lite.
export const CHAT_MODEL = 'gemini-3.1-flash-lite'

// Small guards: they keep a runaway session polite; the real ceiling is the
// server's per-IP rate limit (PROXY_RATE_LIMIT_RPM) and monthly key caps.
export const CHAT_MAX_CHARS = 600
export const CHAT_MAX_PER_SESSION = 20

export const CHAT_READY = CHAT_KEY.startsWith('freellmapi-') || (CHAT_KEY.startsWith('sk-cp-') && !CHAT_KEY.includes('PASTE'))

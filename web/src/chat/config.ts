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
export const CHAT_KEY = 'sk-cp-PASTE-PROFILE-KEY'

// A concrete pick from the server's pool: the workhorse free Gemini — fast,
// strong Persian, generous free tier. Set 'auto:fast' instead to let the router
// choose the quickest healthy model, or any id from the server's /v1/models.
export const CHAT_MODEL = 'gemini-2.5-flash'

// Small guards: they keep a runaway session polite; the real ceiling is the
// server's per-IP rate limit (PROXY_RATE_LIMIT_RPM) and monthly key caps.
export const CHAT_MAX_CHARS = 600
export const CHAT_MAX_PER_SESSION = 20

export const CHAT_READY = CHAT_KEY.startsWith('sk-cp-') && !CHAT_KEY.includes('PASTE')

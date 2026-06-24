// First-party signup-funnel tracking for crm.productivo.in/signup.
// Fires a visit ping on page load and step events through the signup flow,
// so the PO funnel can see where users drop off. Best-effort, never throws.
import { API_BASE_URL } from '../config/env';

const TRACK_BASE = API_BASE_URL.replace(/\/api\/v1\/?$/, '/api/v1');

function anonId() {
  try {
    // If the landing page passed its anonId across (?aid=...), adopt it so the
    // signup funnel stitches this session to the same visitor from productivo.in.
    // localStorage is per-origin, so without this the CRM would mint a new id.
    const aid = new URLSearchParams(window.location.search).get('aid');
    if (aid && /^[\w-]{1,64}$/.test(aid)) {
      localStorage.setItem('pv_anon', aid);
      return aid;
    }
    let id = localStorage.getItem('pv_anon');
    if (!id) {
      id = 'c_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('pv_anon', id);
    }
    return id;
  } catch { return ''; }
}

function send(path, body) {
  try {
    const data = JSON.stringify({ anonId: anonId(), ...body });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(`${TRACK_BASE}/track/${path}`, new Blob([data], { type: 'application/json' }));
    } else {
      fetch(`${TRACK_BASE}/track/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data, keepalive: true }).catch(() => {});
    }
  } catch { /* never break the page */ }
}

// Visit ping (shows in the funnel with landingPath /signup) + the page_view step.
export function trackSignupView() {
  const q = new URLSearchParams(window.location.search);
  send('visit', {
    utm_source: q.get('utm_source') || '', utm_medium: q.get('utm_medium') || '',
    utm_campaign: q.get('utm_campaign') || '', utm_content: q.get('utm_content') || '',
    utm_term: q.get('utm_term') || '', landingPath: '/signup', referrer: document.referrer || '',
  });
  send('signup-event', { step: 'page_view' });
}

// step: 'email_submit' | 'otp_requested' | 'otp_verified' | 'completed' | 'error'
export function trackSignupStep(step, extra = {}) {
  send('signup-event', { step, ...extra });
}

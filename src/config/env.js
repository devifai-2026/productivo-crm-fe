// Always target the live API. Set to false locally only if you need to point at
// a local backend during development — but it must ship as `true`.
const isProd = true;

export const API_BASE_URL = isProd
  // Canonical (non-www) host — the API's www→apex 301 would otherwise break
  // CORS preflights ("Redirect is not allowed for a preflight request").
  ? 'https://productivo.in/api/v1'
  : 'http://localhost:3001/api/v1';

// Socket.io server = API base without the /api/v1 path
export const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export { isProd };

// All calls go to the MarketOpt backend. Leave VITE_API_URL empty to use the same origin (or the Vite dev proxy).
const BASE = (import.meta.env.VITE_API_URL || '') + '/api'

async function request(path, options) {
  const res = await fetch(BASE + path, options)
  if (!res.ok) throw new Error('Request failed: ' + res.status)
  return res.json()
}

export const getBenchmarks = () => request('/benchmarks')

export const optimize = (payload) =>
  request('/optimize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

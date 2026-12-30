// Scan history lives in localStorage only, never on the server.
const KEY = 'sss-history-v1'
const LIMIT = 20

export function loadHistory() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

export function saveHistory(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, LIMIT)))
  } catch {
    // Storage can be full or blocked (private mode). History is optional.
  }
}

export function addToHistory(items, message, result) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    message,
    result,
  }
  const next = [entry, ...items.filter((i) => i.message !== message)].slice(0, LIMIT)
  saveHistory(next)
  return next
}

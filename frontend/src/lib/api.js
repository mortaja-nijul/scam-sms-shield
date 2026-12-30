const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
export const PREVIEW = import.meta.env.MODE === 'preview-page'

// In the standalone preview there is no server, so results for the sample
// messages are bundled at build time (src/lib/preview-data.json, not in git).
const previewFiles = import.meta.glob('./preview-data.json', { eager: true, import: 'default' })
const previewData = Object.values(previewFiles)[0] || {}

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export async function analyzeMessage(message) {
  if (PREVIEW) {
    await new Promise((r) => setTimeout(r, 1400))
    const result = previewData[message.trim()]
    if (!result) throw new ApiError('preview', 'Only sample messages work in the preview.')
    return result
  }
  let response
  try {
    response = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
  } catch {
    throw new ApiError('offline', 'The API is not reachable.')
  }
  if (response.status === 422 || response.status === 413) throw new ApiError('invalid', 'The message was rejected.')
  if (response.status === 429) throw new ApiError('busy', 'Too many checks in a short time.')
  if (!response.ok) throw new ApiError('offline', `The API answered ${response.status}.`)
  return response.json()
}

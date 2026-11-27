const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, { status = 0, detail = [] } = {}) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

async function request(path, options = {}, timeoutMs = 20000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${BASE}${path}`, { ...options, signal: controller.signal })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const friendly =
        res.status === 422 ? 'Some of your answers look invalid. Please go back and check them.'
        : res.status === 429 ? 'Too many requests. Please wait a moment and try again.'
        : res.status === 503 ? 'The prediction model is not available right now.'
        : body.message || 'Something went wrong on our side.'
      throw new ApiError(friendly, { status: res.status, detail: body.detail || [] })
    }
    return body
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err.name === 'AbortError') throw new ApiError('The request took too long. Please try again.')
    throw new ApiError('Could not reach the server. Check your connection and that the API is running.')
  } finally {
    clearTimeout(timer)
  }
}

export const predict = (payload) =>
  request('/api/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

export const getModelInfo = () => request('/api/model-info')

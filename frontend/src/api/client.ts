const BASE = import.meta.env.VITE_API_URL ?? '/api'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error((err as any).error ?? '요청 실패')
  }
  return res.json()
}

// ── Dashboard ──────────────────────────────────────────────
export const getSummary = () => req<any>('/dashboard/summary')
export const getTimeline = () => req<any[]>('/dashboard/timeline')

// ── Properties ────────────────────────────────────────────
export const getProperties = (params?: Record<string, string>) => {
  const q = params ? '?' + new URLSearchParams(params).toString() : ''
  return req<any[]>(`/properties${q}`)
}
export const getProperty = (id: number) => req<any>(`/properties/${id}`)
export const createProperty = (data: any) => req<any>('/properties', { method: 'POST', body: JSON.stringify(data) })
export const updateProperty = (id: number, data: any) => req<any>(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteProperty = (id: number) => req<any>(`/properties/${id}`, { method: 'DELETE' })

// ── Ownerships ────────────────────────────────────────────
export const getOwnerships = (property_id?: number) =>
  req<any[]>(`/ownerships${property_id ? `?property_id=${property_id}` : ''}`)
export const createOwnership = (data: any) => req<any>('/ownerships', { method: 'POST', body: JSON.stringify(data) })
export const updateOwnership = (id: number, data: any) => req<any>(`/ownerships/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteOwnership = (id: number) => req<any>(`/ownerships/${id}`, { method: 'DELETE' })

// ── Mortgages ─────────────────────────────────────────────
export const getMortgages = (params?: Record<string, string>) => {
  const q = params ? '?' + new URLSearchParams(params).toString() : ''
  return req<any[]>(`/mortgages${q}`)
}
export const createMortgage = (data: any) => req<any>('/mortgages', { method: 'POST', body: JSON.stringify(data) })
export const updateMortgage = (id: number, data: any) => req<any>(`/mortgages/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteMortgage = (id: number) => req<any>(`/mortgages/${id}`, { method: 'DELETE' })

// ── Leases ────────────────────────────────────────────────
export const getLeases = (params?: Record<string, string>) => {
  const q = params ? '?' + new URLSearchParams(params).toString() : ''
  return req<any[]>(`/leases${q}`)
}
export const createLease = (data: any) => req<any>('/leases', { method: 'POST', body: JSON.stringify(data) })
export const updateLease = (id: number, data: any) => req<any>(`/leases/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteLease = (id: number) => req<any>(`/leases/${id}`, { method: 'DELETE' })

// ── PDF 파싱 ──────────────────────────────────────────────
export const parsePdf = (formData: FormData) =>
  fetch(`${BASE}/pdf/parse`, { method: 'POST', body: formData })
    .then(async r => { if (!r.ok) throw new Error((await r.json()).error ?? '파싱 실패'); return r.json() })

// ── Attachments ───────────────────────────────────────────
export const getAttachments = (params?: Record<string, string>) => {
  const q = params ? '?' + new URLSearchParams(params).toString() : ''
  return req<any[]>(`/attachments${q}`)
}
export const createAttachment = (data: any) => req<any>('/attachments', { method: 'POST', body: JSON.stringify(data) })
export const updateAttachment = (id: number, data: any) => req<any>(`/attachments/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteAttachment = (id: number) => req<any>(`/attachments/${id}`, { method: 'DELETE' })

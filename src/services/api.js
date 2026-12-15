// All talking to the server lives in this one file.
// In Week 3 we only change this file to point at the real backend.
const BASE = 'http://localhost:3001'

// One helper that does fetch + error check + JSON, so we don't repeat it.
async function request(path, options) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error('Server error')
  return res.json()
}

// ----- Users -----
export async function findUser(employeeId) {
  const users = await request(`/users?employeeId=${encodeURIComponent(employeeId)}`)
  return users[0] // undefined if not found
}

// ----- Assets (inventory master) -----
// "Removed" assets have isActive: false, so old request history still works.
export function getAssets() {
  return request('/assets?isActive=true')
}
export function addAsset(name, quantity) {
  return request('/assets', {
    method: 'POST',
    body: JSON.stringify({ name, quantity, isActive: true }),
  })
}
export function updateAsset(id, changes) {
  return request(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
}
export function removeAsset(id) {
  return updateAsset(id, { isActive: false }) // soft delete
}

// ----- Requests -----
export function getRequests() {
  return request('/requests')
}

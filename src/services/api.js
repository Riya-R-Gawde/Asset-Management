// All talking to the server lives in this one file.
// In Week 3 we only change this file to point at the real backend.
const BASE = 'http://localhost:3001'

async function request(path, options) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error('Server error')
  return res.json()
}
const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) })
const patch = (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) })

// ----- Users -----
export async function findUser(employeeId) {
  const users = await request(`/users?employeeId=${encodeURIComponent(employeeId)}`)
  return users[0] // undefined if not found
}
export const getUsers = () => request('/users')

// ----- Category master -----
export const getCategories = () => request('/categories')
export const addCategory = (name) => post('/categories', { name, isActive: true })
export const updateCategory = (id, changes) => patch(`/categories/${id}`, changes)

// ----- Assets = one row per model (e.g. "Dell Latitude 5450", qty 12) -----
// "Removed" assets have isActive: false, so old history still works.
export const getAssets = () => request('/assets')
export const getAsset = (id) => request(`/assets/${id}`)
export const addAsset = ({ categoryId, modelName, modelNumber, totalQuantity, addedDate, notes }) =>
  post('/assets', {
    categoryId, modelName, modelNumber, totalQuantity, addedDate, notes: notes || '',
    isActive: true, createdAt: new Date().toISOString(),
  })
export const updateAsset = (id, changes) => patch(`/assets/${id}`, changes)
export const removeAsset = (id) => updateAsset(id, { isActive: false }) // soft delete

// ----- Assignments: who holds how many units of which model -----
export const getAssignments = () => request('/assignments')
export const getAssignmentsForUser = (userId) => request(`/assignments?userId=${userId}`)

// ----- Requests (employees ask for a CATEGORY; Admin picks the model at handover) -----
export const getRequests = () => request('/requests')
export const getRequestsForUser = (userId) =>
  request(`/requests?userId=${userId}&_sort=createdAt&_order=desc`)
export const getRequest = (id) => request(`/requests/${id}`)
// requestedAssetId: the model the employee picked ('' = "any available model, IT will choose")
export const createRequest = ({ userId, categoryId, requestedAssetId = '', quantity, priority = 'normal', neededBy = '', reason }) =>
  post('/requests', {
    userId, categoryId, requestedAssetId, quantity, priority, neededBy, reason,
    status: 'pending',
    createdAt: new Date().toISOString(),
    rejectReason: '', proofFile: '', issuedAt: '', assetId: '',
  })
export const updateRequest = (id, changes) => patch(`/requests/${id}`, changes)

// ----- Stock -----
// Add stock after buying outside the app (flowchart: "Buy item" -> "Add stock").
export async function addStockToAsset(assetId, amount) {
  const asset = await getAsset(assetId) // read the latest count first
  return updateAsset(assetId, { totalQuantity: asset.totalQuantity + amount })
}

// Hand over: create an assignment (this lowers "available") and mark the request Issued.
// (In Week 4 the real backend does this as ONE database transaction.)
export async function issueRequest(requestId, assetId) {
  const req = await getRequest(requestId) // always use the latest copy
  if (req.status !== 'in_progress') throw new Error('This request is not ready to be handed over')
  if (!req.proofFile) throw new Error('Upload the approval proof first')

  const asset = await getAsset(assetId)
  if (!asset.isActive) throw new Error('This model was removed from inventory')
  if (asset.categoryId !== req.categoryId) throw new Error('Choose a model from the requested category')

  const existing = await request(`/assignments?assetId=${assetId}`)
  const assigned = existing.reduce((sum, a) => sum + a.quantity, 0)
  if (asset.totalQuantity - assigned < req.quantity) throw new Error('Not enough stock for this model')

  const issuedAt = new Date().toISOString()
  await post('/assignments', { assetId, requestId: req.id, userId: req.userId, quantity: req.quantity, issuedAt })
  return updateRequest(req.id, { status: 'issued', issuedAt, assetId })
}

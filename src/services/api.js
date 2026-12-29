// All talking to the server lives in this one file.
// In Week 3 we only change this file to point at the real backend.
import { isHeld, isResigned } from '../utils/inventory'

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
export const getUser = (id) => request(`/users/${id}`)

// Employee leaves: close open requests, take every asset back, then mark them resigned.
// The status is saved last, so if something fails Admin can simply run it again.
export async function resignEmployee(userId) {
  const now = new Date().toISOString()
  const [requests, held] = await Promise.all([getRequestsForUser(userId), getAssignmentsForUser(userId)])
  for (const r of requests.filter((x) => !['issued', 'rejected'].includes(x.status))) {
    await updateRequest(r.id, { status: 'rejected', rejectReason: 'Employee resigned' })
  }
  for (const a of held.filter(isHeld)) await patch(`/assignments/${a.id}`, { returnedAt: now })
  return patch(`/users/${userId}`, { status: 'resigned', resignedAt: now })
}

// ----- Category master -----
export const getCategories = () => request('/categories')
export const addCategory = (name) => post('/categories', { name, isActive: true })
export const updateCategory = (id, changes) => patch(`/categories/${id}`, changes)

// ----- Assets = one row per model (e.g. "Dell Latitude 5450", qty 12) -----
// "Removed" assets have isActive: false, so old history still works.
export const getAssets = () => request('/assets')
export const getAsset = (id) => request(`/assets/${id}`)
export const addAsset = ({ categoryId, modelName, modelNumber, totalQuantity, addedDate, notes, vendorId }) =>
  post('/assets', {
    categoryId, modelName, modelNumber, totalQuantity, addedDate, notes: notes || '',
    isActive: true, createdAt: new Date().toISOString(),
  }).then(async (asset) => {
    await addPurchase(asset.id, vendorId, totalQuantity, addedDate)
    return asset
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
export async function addStockToAsset(assetId, amount, vendorId) {
  const asset = await getAsset(assetId) // read the latest count first
  const updated = await updateAsset(assetId, { totalQuantity: asset.totalQuantity + amount })
  await addPurchase(assetId, vendorId, amount)
  return updated
}

// Hand over: create an assignment (this lowers "available") and mark the request Issued.
// (In Week 4 the real backend does this as ONE database transaction.)
export async function issueRequest(requestId, assetId) {
  const req = await getRequest(requestId) // always use the latest copy
  if (req.status !== 'in_progress') throw new Error('This request is not ready to be handed over')
  if (!req.proofFile) throw new Error('Upload the approval proof first')

  if (isResigned(await getUser(req.userId))) throw new Error('This employee has resigned')

  const asset = await getAsset(assetId)
  if (!asset.isActive) throw new Error('This model was removed from inventory')
  if (asset.categoryId !== req.categoryId) throw new Error('Choose a model from the requested category')

  const existing = await request(`/assignments?assetId=${assetId}`)
  const assigned = existing.filter(isHeld).reduce((sum, a) => sum + a.quantity, 0)
  if (asset.totalQuantity - assigned < req.quantity) throw new Error('Not enough stock for this model')

  const issuedAt = new Date().toISOString()
  await post('/assignments', { assetId, requestId: req.id, userId: req.userId, quantity: req.quantity, issuedAt })
  return updateRequest(req.id, { status: 'issued', issuedAt, assetId })
}

// ----- Vendors, purchases and returns -----
export const getVendors = () => request('/vendors')
export const addVendor = (vendor) => post('/vendors', vendor)
export const getPurchases = () => request('/purchases')
export const getVendorReturns = () => request('/vendorReturns')
// vendorId null = a manual quantity correction, not a purchase
export const addPurchase = (assetId, vendorId, quantity, date = new Date().toISOString()) =>
  post('/purchases', { assetId, vendorId, quantity, date })

export async function returnToVendor({ assetId, vendorId, quantity, reason }) {
  const [asset, held, bought, returned] = await Promise.all([
    getAsset(assetId), request(`/assignments?assetId=${assetId}`),
    request(`/purchases?assetId=${assetId}&vendorId=${vendorId}`),
    request(`/vendorReturns?assetId=${assetId}&vendorId=${vendorId}`),
  ])
  const sum = (rows) => rows.reduce((s, r) => s + r.quantity, 0)
  const max = Math.min(asset.totalQuantity - sum(held.filter(isHeld)), sum(bought) - sum(returned))
  if (quantity > max) throw new Error(`Only ${max} unit(s) can be returned`)
  await updateAsset(assetId, { totalQuantity: asset.totalQuantity - quantity })
  return post('/vendorReturns', { assetId, vendorId, quantity, reason, date: new Date().toISOString() })
}

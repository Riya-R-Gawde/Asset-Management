import { useEffect, useState } from 'react'
import useInventoryData from './useInventoryData'
import { getVendors, getPurchases, getVendorReturns } from '../services/api'
import { assetTag, isHeld, isResigned } from '../utils/inventory'

// Read-only data for the super admin, joined into ready-to-show rows.
export default function useReportData() {
  const base = useInventoryData()
  const [extra, setExtra] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    Promise.all([getVendors(), getPurchases(), getVendorReturns()])
      .then(([vendors, purchases, returns]) => setExtra({ vendors, purchases, returns }))
      .catch(() => setFailed(true))
  }, [])

  const { enriched, assignments, users, requests, categories } = base
  const { vendors = [], purchases = [], returns = [] } = extra || {}
  const find = (list, id) => list.find((x) => x.id === id)
  const person = (id) => find(users, id) || {}
  const model = (id) => find(enriched, id) || {}

  const move = (key, date, assetId, event, change, party, details) =>
    ({ key, date, assetId, tag: assetTag(assetId), model: model(assetId).modelName, event, change, party, details })
  const movements = [
    ...purchases.map((p) => move(`p${p.id}`, p.date, p.assetId, p.vendorId ? 'Bought' : 'Quantity corrected', p.quantity, find(vendors, p.vendorId)?.name, '')),
    ...assignments.map((a) => move(`a${a.id}`, a.issuedAt, a.assetId, 'Issued', -a.quantity, person(a.userId).name, `Request #${a.requestId}`)),
    ...assignments.filter((a) => a.returnedAt).map((a) => move(`e${a.id}`, a.returnedAt, a.assetId, 'Returned by employee', a.quantity, person(a.userId).name, `Request #${a.requestId}`)),
    ...returns.map((r) => move(`r${r.id}`, r.date, r.assetId, 'Returned to vendor', -r.quantity, find(vendors, r.vendorId)?.name, r.reason)),
  ].sort((a, b) => b.date.localeCompare(a.date))

  const requestRows = requests.map((r) => ({
    ...r, key: r.id, date: r.createdAt, who: person(r.userId).name, department: person(r.userId).department,
    category: find(categories, r.categoryId)?.name, model: model(r.assetId).modelName,
  })).sort((a, b) => b.date.localeCompare(a.date))

  // records = every handover ever made; holdings = only what is still with an employee
  const records = assignments.map((a) => {
    const u = person(a.userId), m = model(a.assetId)
    return { key: a.id, date: a.issuedAt, userId: a.userId, assetId: a.assetId, employeeId: u.employeeId, who: u.name,
      department: u.department, tag: m.tag, model: m.modelName, modelNumber: m.modelNumber, category: m.categoryName,
      returnedAt: a.returnedAt, employeeStatus: isResigned(u) ? 'Resigned' : 'Active', quantity: a.quantity, requestId: a.requestId }
  }).sort((a, b) => b.date.localeCompare(a.date))
  const holdings = records.filter(isHeld)

  return { ...base, loading: base.loading || (!extra && !failed), error: base.error || (failed ? 'Could not load vendor data. Restart "npm run api".' : ''),
    vendors, purchases, returns, movements, requestRows, records, holdings }
}

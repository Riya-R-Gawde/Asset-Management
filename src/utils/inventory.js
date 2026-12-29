// Stock maths lives here so every page shows the same numbers.
//   total     = units we own of a model
//   assigned  = units currently with employees (sum of assignments)
//   available = total - assigned   (never stored, always calculated)
export const LOW_STOCK_LIMIT = 2

// A friendly asset tag from the id: 7 -> "AST-0007"
export const assetTag = (id) => `AST-${String(id).padStart(4, '0')}`

export function stockState(available) {
  if (available <= 0) return 'out'
  if (available <= LOW_STOCK_LIMIT) return 'low'
  return 'ok'
}

// An assignment with returnedAt is history only: those units are back in stock.
export const isHeld = (assignment) => !assignment.returnedAt
export const isResigned = (user) => user?.status === 'resigned'

// Add assigned / available / categoryName to every asset row.
export function enrichAssets(assets, assignments, categories) {
  const assignedBy = {}
  assignments.filter(isHeld).forEach((a) => { assignedBy[a.assetId] = (assignedBy[a.assetId] || 0) + a.quantity })
  return assets.map((a) => {
    const assigned = assignedBy[a.id] || 0
    return {
      ...a,
      tag: assetTag(a.id),
      assigned,
      available: a.totalQuantity - assigned,
      categoryName: categories.find((c) => c.id === a.categoryId)?.name || 'Uncategorised',
    }
  })
}

// One row per active category: models, total, available, assigned
export function summarizeCategories(categories, enriched) {
  return categories.filter((c) => c.isActive).map((c) => {
    const models = enriched.filter((a) => a.categoryId === c.id && a.isActive)
    const total = models.reduce((s, a) => s + a.totalQuantity, 0)
    const assigned = models.reduce((s, a) => s + a.assigned, 0)
    return { id: c.id, name: c.name, models: models.length, total, assigned, available: total - assigned }
  })
}

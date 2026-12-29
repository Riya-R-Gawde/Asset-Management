import { useState } from 'react'
import VendorSelect from './VendorSelect'
import Modal from './Modal'
import FormInput from './FormInput'
import Button from './Button'
import { addAsset, addCategory } from '../services/api'
import { todayStr } from '../utils/format'

const NEW = '__new__' // the "+ New category" option in the dropdown

// "Add new asset": pick a category, then model name, model number, quantity and add date.
// defaultCategoryId + lockCategory are used when Admin adds a model from a request.
export default function AddAssetModal({ categories, assets, defaultCategoryId = '', lockCategory = false, onClose, onSaved }) {
  const [categoryId, setCategoryId] = useState(defaultCategoryId ? String(defaultCategoryId) : '')
  const [newCategory, setNewCategory] = useState('')
  const [modelName, setModelName] = useState('')
  const [modelNumber, setModelNumber] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [addedDate, setAddedDate] = useState(todayStr())
  const [notes, setNotes] = useState('')
  const [vendorId, setVendorId] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const activeCategories = categories.filter((c) => c.isActive)

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    const errs = {}
    const makingNew = categoryId === NEW

    if (!categoryId) errs.category = 'Select a category'
    if (makingNew) {
      if (!newCategory.trim()) errs.newCategory = 'Enter the new category name'
      else if (categories.some((c) => c.name.toLowerCase() === newCategory.trim().toLowerCase()))
        errs.newCategory = 'This category already exists. Select it from the list'
    }
    if (!vendorId) errs.vendor = 'Select a vendor'
    if (!modelName.trim()) errs.modelName = 'Enter the model name'
    if (!modelNumber.trim()) errs.modelNumber = 'Enter the model number'
    if (!/^\d+$/.test(quantity) || Number(quantity) < 1) errs.quantity = 'Quantity must be a whole number, 1 or more'
    if (!addedDate) errs.addedDate = 'Choose the date'
    else if (addedDate > todayStr()) errs.addedDate = 'Date cannot be in the future'

    // Same model number in the same category = add stock to it instead
    if (!errs.modelNumber && !makingNew && categoryId) {
      const dup = assets.some((a) => a.isActive && a.categoryId === Number(categoryId)
        && a.modelNumber.toLowerCase() === modelNumber.trim().toLowerCase())
      if (dup) errs.modelNumber = 'This model already exists. Open it and use "Add stock" instead'
    }

    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    try {
      let catId = Number(categoryId)
      if (makingNew) catId = (await addCategory(newCategory.trim())).id
      const saved = await addAsset({
        categoryId: catId, modelName: modelName.trim(), modelNumber: modelNumber.trim(),
        totalQuantity: Number(quantity), addedDate, notes: notes.trim(), vendorId: Number(vendorId),
      })
      await onSaved(saved)
    } catch {
      setFormError('Could not save the asset. Try again.')
      setSaving(false)
    }
  }

  return (
    <Modal title="Add new asset" onClose={onClose} wide>
      {formError && <div className="alert-error">{formError}</div>}
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" value={categoryId} disabled={lockCategory}
              onChange={(e) => setCategoryId(e.target.value)} className={errors.category ? 'has-error' : ''}>
              <option value="">Select a category</option>
              {activeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              {!lockCategory && <option value={NEW}>+ New category…</option>}
            </select>
            {errors.category && <span className="error-text">{errors.category}</span>}
          </div>
          {categoryId === NEW && (
            <FormInput label="New category name" id="newCategory" value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)} error={errors.newCategory} placeholder="e.g. Tablet" />
          )}
          <FormInput label="Model name" id="modelName" value={modelName} placeholder="e.g. Dell Latitude 5450"
            onChange={(e) => setModelName(e.target.value)} error={errors.modelName} />
          <FormInput label="Model number" id="modelNumber" value={modelNumber} placeholder="e.g. LAT-5450"
            onChange={(e) => setModelNumber(e.target.value)} error={errors.modelNumber} />
          <VendorSelect value={vendorId} onChange={setVendorId} error={errors.vendor} />
          <FormInput label="Quantity" id="quantity" type="number" min="1" value={quantity}
            onChange={(e) => setQuantity(e.target.value)} error={errors.quantity} />
          <FormInput label="Add date" id="addedDate" type="date" max={todayStr()} value={addedDate}
            onChange={(e) => setAddedDate(e.target.value)} error={errors.addedDate} />
        </div>
        <div className="field">
          <label htmlFor="notes">Notes (optional)</label>
          <textarea id="notes" rows="2" value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Specs, vendor, warranty…" />
        </div>
        <div className="modal-actions">
          <Button text="Cancel" variant="secondary" onClick={onClose} />
          <Button text={saving ? 'Saving...' : 'Save asset'} type="submit" disabled={saving} />
        </div>
      </form>
    </Modal>
  )
}

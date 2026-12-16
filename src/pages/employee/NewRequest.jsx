import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import FormInput from '../../components/FormInput'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import StockBadge from '../../components/StockBadge'
import { useAuth } from '../../context/AuthContext'
import { getCategories, getAssets, getAssignments, createRequest } from '../../services/api'
import { enrichAssets } from '../../utils/inventory'
import { PRIORITY } from '../../utils/status'
import { todayStr, formatDay } from '../../utils/format'

const ANY = 'any' // "No preference: IT will choose the model"

export default function NewRequest() {
  const { user } = useAuth()
  const [categories, setCategories] = useState([])
  const [models, setModels] = useState([]) // active models with stock numbers
  const [categoryId, setCategoryId] = useState('')
  const [modelId, setModelId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [priority, setPriority] = useState('normal')
  const [neededBy, setNeededBy] = useState('')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(null) // the request that was just created

  useEffect(() => {
    Promise.all([getCategories(), getAssets(), getAssignments()])
      .then(([cats, assets, assignments]) => {
        setCategories(cats.filter((c) => c.isActive))
        setModels(enrichAssets(assets, assignments, cats).filter((a) => a.isActive))
      })
      .catch(() => setFormError('Server not reachable. Is "npm run api" running?'))
  }, [])

  // Only models of the chosen category are offered in the second dropdown
  const categoryModels = models.filter((m) => String(m.categoryId) === categoryId)
  const category = categories.find((c) => String(c.id) === categoryId)
  const model = categoryModels.find((m) => String(m.id) === modelId)
  const qty = Number(quantity) || 0
  const categoryAvailable = categoryModels.reduce((s, m) => s + m.available, 0)

  function changeCategory(e) {
    setCategoryId(e.target.value)
    setModelId('') // the old model belongs to the old category
    setErrors({})
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSent(null)

    const errs = {}
    if (!categoryId) errs.category = 'Choose a category'
    if (categoryId && !modelId) errs.model = 'Choose a model, or "Any available model"'
    if (!/^\d+$/.test(quantity) || Number(quantity) < 1) errs.quantity = 'Quantity must be a whole number, 1 or more'
    else if (Number(quantity) > 20) errs.quantity = 'For more than 20 units, please contact IT'
    if (neededBy && neededBy < todayStr()) errs.neededBy = 'Date cannot be in the past'
    if (!reason.trim()) errs.reason = 'Enter a reason'
    else if (reason.trim().length < 10) errs.reason = 'Please give a little more detail (at least 10 characters)'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    try {
      const saved = await createRequest({
        userId: user.id, categoryId: Number(categoryId),
        requestedAssetId: modelId === ANY ? '' : Number(modelId),
        quantity: Number(quantity), priority, neededBy, reason: reason.trim(),
      })
      setSent({ id: saved.id, label: `${quantity} × ${model ? model.modelName : category.name}` })
      setCategoryId(''); setModelId(''); setQuantity('1'); setPriority('normal'); setNeededBy(''); setReason('')
    } catch {
      setFormError('Could not send the request. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>New request</h2>
          <p className="muted">Request hardware or accessories. IT will review it and keep you updated.</p>
        </div>
      </div>

      {sent && (
        <div className="alert-success">
          Request #{sent.id} sent for {sent.label}. <Link to="/employee/requests">Track it in Request history</Link>
        </div>
      )}
      {formError && <div className="alert-error">{formError}</div>}

      <div className="two-col new-req-grid">
        <Card>
          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="category">1. Category</label>
              <select id="category" value={categoryId} onChange={changeCategory} className={errors.category ? 'has-error' : ''}>
                <option value="">Select a category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.category && <span className="error-text">{errors.category}</span>}
            </div>

            <div className="field">
              <label htmlFor="model">2. Model</label>
              <select id="model" value={modelId} disabled={!categoryId} onChange={(e) => setModelId(e.target.value)}
                className={errors.model ? 'has-error' : ''}>
                <option value="">{categoryId ? 'Select a model' : 'Choose a category first'}</option>
                {categoryId && <option value={ANY}>Any available model (IT will choose)</option>}
                {categoryModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.modelName} ({m.modelNumber}) — {m.available > 0 ? `${m.available} available` : 'Out of stock'}
                  </option>
                ))}
              </select>
              {errors.model && <span className="error-text">{errors.model}</span>}
              {categoryId && categoryModels.length === 0 && (
                <span className="hint hint-warn">No {category?.name} models are listed yet. Choose "Any available model" and IT will arrange one.</span>
              )}
            </div>

            {/* Preview of the chosen model */}
            {model && (
              <div className="model-preview">
                <div className="model-preview-head">
                  <strong>{model.modelName}</strong>
                  <StockBadge available={model.available} />
                </div>
                <div className="muted">Model no. {model.modelNumber}</div>
                {model.notes && <div className="muted">{model.notes}</div>}
                {model.available === 0 && (
                  <div className="hint hint-warn">Out of stock right now. You can still request it and IT will arrange it, but it may take longer.</div>
                )}
              </div>
            )}
            {modelId === ANY && (
              <div className="model-preview">
                <strong>Any available {category?.name}</strong>
                <div className="muted">{categoryAvailable > 0 ? `${categoryAvailable} unit(s) available across ${categoryModels.length} model(s).` : 'Currently out of stock. IT will arrange one.'}</div>
              </div>
            )}

            <div className="form-grid">
              <FormInput label="3. Quantity" id="quantity" type="number" min="1" max="20" value={quantity}
                onChange={(e) => setQuantity(e.target.value)} error={errors.quantity} />
              <div className="field">
                <label htmlFor="priority">Priority</label>
                <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {Object.entries(PRIORITY).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
                </select>
              </div>
            </div>
            {model && model.available > 0 && qty > model.available && (
              <div className="hint hint-warn" style={{ marginBottom: 14 }}>
                Only {model.available} in stock. IT will arrange the remaining {qty - model.available}.
              </div>
            )}

            <FormInput label="Needed by (optional)" id="neededBy" type="date" min={todayStr()} value={neededBy}
              onChange={(e) => setNeededBy(e.target.value)} error={errors.neededBy} />

            <div className="field">
              <label htmlFor="reason">4. Business reason</label>
              <textarea id="reason" rows="3" value={reason} onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. My laptop battery lasts under an hour and I travel to client sites." className={errors.reason ? 'has-error' : ''} />
              {errors.reason && <span className="error-text">{errors.reason}</span>}
            </div>

            <div className="actions">
              <Button text={saving ? 'Sending...' : 'Submit request'} type="submit" icon="checkCircle" disabled={saving} />
              <Link to="/employee"><Button text="Cancel" variant="secondary" /></Link>
            </div>
          </form>
        </Card>

        <div>
          <Card>
            <h3>Request summary</h3>
            <dl className="details">
              <dt>Requested for</dt><dd>{user.name} ({user.employeeId})</dd>
              <dt>Category</dt><dd>{category?.name || <span className="muted">—</span>}</dd>
              <dt>Model</dt><dd>{model ? model.modelName : modelId === ANY ? 'Any available model' : <span className="muted">—</span>}</dd>
              <dt>Quantity</dt><dd>{quantity || '—'}</dd>
              <dt>Priority</dt><dd>{PRIORITY[priority].label}</dd>
              <dt>Needed by</dt><dd>{neededBy ? formatDay(neededBy) : <span className="muted">Not set</span>}</dd>
            </dl>
          </Card>
          <Card>
            <h3>What happens next</h3>
            <ol className="how-list">
              <li><Icon name="clock" size={16} /> <span><strong>Pending:</strong> IT receives your request.</span></li>
              <li><Icon name="eye" size={16} /> <span><strong>Seen:</strong> IT has opened it.</span></li>
              <li><Icon name="refresh" size={16} /> <span><strong>In progress:</strong> approval and stock check.</span></li>
              <li><Icon name="checkCircle" size={16} /> <span><strong>Issued:</strong> the asset is handed over to you.</span></li>
            </ol>
          </Card>
        </div>
      </div>
    </Layout>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import VendorSelect from '../../components/VendorSelect'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import StatusBadge from '../../components/StatusBadge'
import StockBadge from '../../components/StockBadge'
import PriorityBadge from '../../components/PriorityBadge'
import AddAssetModal from '../../components/AddAssetModal'
import useInventoryData from '../../hooks/useInventoryData'
import { updateRequest, addStockToAsset, issueRequest } from '../../services/api'
import { canMove, isLocked } from '../../utils/status'
import { formatDate, formatDay } from '../../utils/format'

const STEPS = ['Pending', 'Seen', 'In progress', 'Issued / Rejected']
const STEP_OF = { pending: 0, seen: 1, in_progress: 2, issued: 3, rejected: 3 }

export default function Review() {
  const { id } = useParams()
  const { loading, error: loadError, requests, categories, enriched, users, reload } = useInventoryData()
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [pickedId, setPickedId] = useState(null)
  const [units, setUnits] = useState('')
  const [vendorId, setVendorId] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const req = requests.find((r) => String(r.id) === id)
  const seenRef = useRef(false)

  // A pending request is marked "Seen" the moment Admin opens it.
  useEffect(() => {
    if (req && req.status === 'pending' && !seenRef.current) {
      seenRef.current = true
      updateRequest(req.id, { status: 'seen' }).then(reload).catch(() => setError('Could not mark the request as seen'))
    }
  }, [req, reload])

  // Runs an action with a busy flag and shared error handling.
  async function run(action, message = '') {
    setBusy(true); setError(''); setInfo('')
    try {
      await action()
      await reload()
      if (message) setInfo(message)
    } catch (e) {
      setError(e.message === 'Server error' ? 'Something went wrong. Try again.' : e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!req) {
    return (
      <Layout>
        {loadError && <div className="alert-error">{loadError}</div>}
        {loading ? <p className="muted">Loading…</p> : !loadError && <div className="alert-error">Request not found.</div>}
        <Link to="/admin/requests">← Back to requests</Link>
      </Layout>
    )
  }

  const employee = users.find((u) => u.id === req.userId)
  const category = categories.find((c) => c.id === req.categoryId)
  const models = enriched.filter((a) => a.categoryId === req.categoryId && a.isActive)
  const issuedModel = enriched.find((a) => a.id === req.assetId)

  // Default pick: the model the employee asked for, otherwise the first model with enough stock
  const requestedModel = models.find((m) => m.id === req.requestedAssetId)
  const bestMatch = models.find((m) => m.available >= req.quantity)
  const chosen = models.find((m) => m.id === pickedId) || requestedModel || bestMatch || null
  const enough = !!chosen && chosen.available >= req.quantity
  const totalAvailable = models.reduce((s, m) => s + m.available, 0)
  const locked = isLocked(req.status)
  const canHandOver = req.status === 'in_progress' && !!req.proofFile && enough
  const step = STEP_OF[req.status]

  const startReview = () => run(async () => {
    if (!canMove(req.status, 'in_progress')) throw new Error('This request cannot be moved to In progress')
    await updateRequest(req.id, { status: 'in_progress' })
  })

  const reject = () => run(async () => {
    if (!rejectReason.trim()) throw new Error('Enter a reason for rejecting')
    if (!canMove(req.status, 'rejected')) throw new Error('This request cannot be rejected now')
    await updateRequest(req.id, { status: 'rejected', rejectReason: rejectReason.trim() })
    setRejecting(false)
  })

  // Only the file NAME is saved for now. Real upload (multer) comes in Week 4.
  const attachProof = (e) => run(async () => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) throw new Error('Choose an image (screenshot)')
    if (file.size > 5 * 1024 * 1024) throw new Error('Image must be under 5 MB')
    await updateRequest(req.id, { proofFile: file.name })
  }, 'Proof attached')

  const handleAddStock = () => run(async () => {
    if (!chosen) throw new Error('Choose a model first')
    if (!/^\d+$/.test(units) || Number(units) < 1) throw new Error('Enter a whole number, 1 or more')
    if (!vendorId) throw new Error('Select a vendor')
    await addStockToAsset(chosen.id, Number(units), Number(vendorId))
    setUnits('')
  }, 'Stock added')

  const handOver = () => run(() => issueRequest(req.id, chosen.id), 'Asset handed over')

  return (
    <Layout>
      <p><Link to="/admin/requests" className="back-link"><Icon name="arrowLeft" size={16} /> Requests</Link></p>
      <div className="page-head">
        <h2>Request #{req.id} <StatusBadge status={req.status} /> <PriorityBadge priority={req.priority} /></h2>
      </div>

      <div className="stepper">
        {STEPS.map((label, i) => {
          const done = i < step || (i === step && req.status === 'issued')
          const rejected = i === 3 && req.status === 'rejected'
          return (
            <div key={label} className={`step${done ? ' done' : ''}${i === step ? ' current' : ''}${rejected ? ' rejected' : ''}`}>
              <div className="step-dot">{done ? <Icon name="checkCircle" size={16} /> : rejected ? <Icon name="xCircle" size={16} /> : i + 1}</div>
              <span>{i === 3 ? (req.status === 'rejected' ? 'Rejected' : 'Issued') : label}</span>
            </div>
          )
        })}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {info && <div className="alert-success">{info}</div>}

      <div className="two-col review-grid">
        <div>
          <Card>
            <h3>Request details</h3>
            <dl className="details">
              <dt>Employee</dt><dd><strong>{employee?.name}</strong> ({employee?.employeeId})</dd>
              <dt>Department</dt><dd>{employee?.department}</dd>
              <dt>Category</dt><dd>{category?.name}</dd>
              <dt>Requested model</dt><dd>{req.requestedAssetId === '' ? 'Any available model' : enriched.find((a) => a.id === req.requestedAssetId)?.modelName || '—'}</dd>
              <dt>Quantity</dt><dd>{req.quantity}</dd>
              <dt>Priority</dt><dd><PriorityBadge priority={req.priority} /></dd>
              <dt>Needed by</dt><dd>{req.neededBy ? formatDay(req.neededBy) : <span className="muted">Not set</span>}</dd>
              <dt>Reason</dt><dd>{req.reason}</dd>
              <dt>Requested on</dt><dd>{formatDate(req.createdAt)}</dd>
              {req.proofFile && <><dt>Approval proof</dt><dd><Icon name="file" size={14} /> {req.proofFile}</dd></>}
              {req.status === 'rejected' && <><dt>Reject reason</dt><dd>{req.rejectReason}</dd></>}
              {req.status === 'issued' && (
                <>
                  <dt>Issued asset</dt>
                  <dd>{issuedModel ? <Link to={`/admin/assets/${issuedModel.id}`}>{issuedModel.modelName} ({issuedModel.modelNumber})</Link> : '—'}</dd>
                  <dt>Issued on</dt><dd>{formatDate(req.issuedAt)}</dd>
                </>
              )}
            </dl>
          </Card>
        </div>

        <div>
          {locked ? (
            <Card><p className="muted">This request is {req.status} and can no longer be changed.</p></Card>
          ) : (
            <>
              {req.status === 'seen' && (
                <Card>
                  <h3>Step 1: Start review</h3>
                  <p className="muted">Send the request for approval outside this app, then start the review.</p>
                  <Button text="Start review" onClick={startReview} disabled={busy} />
                </Card>
              )}

              {req.status === 'in_progress' && (
                <>
                  <Card>
                    <h3>Step 2: Approval proof</h3>
                    <p className="muted">Approval happens outside the app. Attach the approval screenshot.</p>
                    {req.proofFile
                      ? <p><span className="badge badge-ok">Attached</span> {req.proofFile}</p>
                      : <p className="error-text">No proof attached yet</p>}
                    <input type="file" accept="image/*" onChange={attachProof} disabled={busy} />
                  </Card>

                  <Card>
                    <h3>Step 3: Stock check</h3>
                    <p>Needed: <strong>{req.quantity} × {category?.name}</strong> · Available in this category: <strong>{totalAvailable}</strong></p>
                    {models.length === 0 ? (
                      <p className="muted">There is no {category?.name} model in inventory yet. Buy the item outside the app, then add it.</p>
                    ) : (
                      <div className="model-list">
                        {models.map((m) => (
                          <label key={m.id} className={`model-option${chosen?.id === m.id ? ' selected' : ''}`}>
                            <input type="radio" name="model" checked={chosen?.id === m.id} onChange={() => setPickedId(m.id)} />
                            <div className="model-text">
                              <strong>{m.modelName}</strong>{m.id === req.requestedAssetId && <span className="badge badge-seen" style={{ marginLeft: 8 }}>Requested</span>}
                              <div className="muted">{m.modelNumber} · {m.available} available</div>
                            </div>
                            <StockBadge available={m.available} />
                          </label>
                        ))}
                      </div>
                    )}

                    {chosen && !enough && (
                      <div className="alert-warn">
                        <strong>Short by {req.quantity - chosen.available}</strong> for {chosen.modelName}. Buy the item outside the app, then add the stock here.
                      </div>
                    )}
                    {chosen && !enough && bestMatch && bestMatch.id !== chosen.id && (
                      <p className="hint">{bestMatch.modelName} has enough stock if the employee accepts an alternative.</p>
                    )}
                    {chosen && enough && <p className="ok-text"><Icon name="checkCircle" size={15} /> {chosen.modelName} has enough stock.</p>}

                    <div className="row-form" style={{ marginTop: 12 }}>
                      {chosen && (
                        <>
                          <div className="field">
                            <label htmlFor="stockUnits">Units bought for selected model</label>
                            <input id="stockUnits" type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} />
                          </div>
                          <VendorSelect value={vendorId} onChange={setVendorId} />
                          <Button text="Add stock" onClick={handleAddStock} disabled={busy} />
                        </>
                      )}
                      <Button text="Add new model" icon="plus" variant="secondary" onClick={() => setShowAdd(true)} />
                    </div>
                  </Card>

                  <Card>
                    <h3>Step 4: Hand over</h3>
                    {!canHandOver && (
                      <p className="muted">
                        {!req.proofFile ? 'Attach approval proof first. ' : ''}
                        {!enough ? 'Select a model with enough stock (add stock if needed).' : ''}
                      </p>
                    )}
                    {canHandOver && <p className="muted">This will assign {req.quantity} × {chosen.modelName} to {employee?.name}.</p>}
                    <Button text="Hand over asset" icon="checkCircle" onClick={handOver} disabled={!canHandOver || busy} />
                  </Card>
                </>
              )}

              <Card>
                <h3>Reject request</h3>
                {rejecting ? (
                  <>
                    <div className="field">
                      <label htmlFor="rr">Reason (shown to the employee)</label>
                      <textarea id="rr" rows="2" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                    </div>
                    <div className="actions">
                      <Button text="Confirm reject" variant="danger" onClick={reject} disabled={busy} />
                      <Button text="Cancel" variant="secondary" onClick={() => setRejecting(false)} />
                    </div>
                  </>
                ) : (
                  <Button text="Reject request" variant="danger" onClick={() => setRejecting(true)} />
                )}
              </Card>
            </>
          )}
        </div>
      </div>

      {showAdd && (
        <AddAssetModal categories={categories} assets={enriched} defaultCategoryId={req.categoryId} lockCategory
          onClose={() => setShowAdd(false)}
          onSaved={async (a) => { setShowAdd(false); setPickedId(a.id); setInfo(`Added ${a.modelName}`); await reload() }} />
      )}
    </Layout>
  )
}

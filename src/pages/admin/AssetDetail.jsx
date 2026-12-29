import { isHeld } from '../../utils/inventory'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import VendorSelect from '../../components/VendorSelect'
import Modal from '../../components/Modal'
import FormInput from '../../components/FormInput'
import StatCard from '../../components/StatCard'
import StockBadge from '../../components/StockBadge'
import ConfirmModal from '../../components/ConfirmModal'
import useInventoryData from '../../hooks/useInventoryData'
import { addStockToAsset, updateAsset, removeAsset, addPurchase } from '../../services/api'
import { formatDate, formatDay } from '../../utils/format'

// Full details of one model: stock, who holds it, and what happened to it.
export default function AssetDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { loading, error, enriched, assignments, users, reload } = useInventoryData()
  const [modal, setModal] = useState(null) // 'stock' | 'edit' | 'remove'
  const [notice, setNotice] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  // form drafts
  const [vendorId, setVendorId] = useState('')
  const [units, setUnits] = useState('1')
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [totalQty, setTotalQty] = useState('')
  const [notes, setNotes] = useState('')

  const asset = enriched.find((a) => String(a.id) === id)
  const records = assignments
    .filter((a) => String(a.assetId) === id)
    .map((a) => ({ ...a, employee: users.find((u) => u.id === a.userId) }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))

  const holders = records.filter(isHeld)
  const events = records.flatMap((r) => [
    { key: `i${r.id}`, at: r.issuedAt, text: `${r.quantity} unit(s) issued to ${r.employee?.name}`, note: ` · Request #${r.requestId}` },
    ...(r.returnedAt ? [{ key: `r${r.id}`, at: r.returnedAt, text: `${r.quantity} unit(s) returned by ${r.employee?.name}`, note: '' }] : []),
  ]).sort((a, b) => b.at.localeCompare(a.at))

  function open(kind) {
    setFormError('')
    if (kind === 'stock') { setUnits('1'); setVendorId('') }
    if (kind === 'edit') {
      setName(asset.modelName); setNumber(asset.modelNumber)
      setTotalQty(String(asset.totalQuantity)); setNotes(asset.notes || '')
    }
    setModal(kind)
  }

  async function save(action, message) {
    setBusy(true)
    try {
      await action()
      setModal(null)
      setNotice(message)
      await reload()
    } catch {
      setFormError('Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function submitStock(e) {
    e.preventDefault()
    if (!/^\d+$/.test(units) || Number(units) < 1) return setFormError('Enter a whole number, 1 or more')
    if (!vendorId) return setFormError('Select a vendor')
    save(() => addStockToAsset(asset.id, Number(units), Number(vendorId)), `Added ${units} unit(s) to stock`)
  }

  function submitEdit(e) {
    e.preventDefault()
    if (!name.trim()) return setFormError('Model name cannot be empty')
    if (!number.trim()) return setFormError('Model number cannot be empty')
    if (!/^\d+$/.test(totalQty)) return setFormError('Total quantity must be a whole number')
    if (Number(totalQty) < asset.assigned) return setFormError(`Total cannot be below ${asset.assigned}, the units already assigned`)
    save(async () => {
      await updateAsset(asset.id, {
        modelName: name.trim(), modelNumber: number.trim(), totalQuantity: Number(totalQty), notes: notes.trim(),
      })
      const change = Number(totalQty) - asset.totalQuantity
      if (change) await addPurchase(asset.id, null, change)
    }, 'Asset updated')
  }

  async function confirmRemove() {
    setBusy(true)
    try {
      await removeAsset(asset.id)
      navigate('/admin/inventory')
    } catch {
      setFormError('Could not remove the asset')
      setBusy(false)
    }
  }

  return (
    <Layout>
      <p><Link to="/admin/inventory" className="back-link"><Icon name="arrowLeft" size={16} /> Inventory master</Link></p>
      {error && <div className="alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !error && !asset && <div className="alert-error">Asset not found.</div>}
      {notice && <div className="alert-success">{notice}</div>}

      {asset && (
        <>
          <div className="page-head">
            <div>
              <h2>{asset.modelName} {!asset.isActive && <span className="badge badge-out">Removed</span>}</h2>
              <p className="muted">{asset.tag} · {asset.categoryName}</p>
            </div>
            {asset.isActive && (
              <div className="actions">
                <Button text="Add stock" icon="plus" onClick={() => open('stock')} />
                <Button text="Edit" icon="edit" variant="secondary" onClick={() => open('edit')} />
                <Button text="Remove" icon="trash" variant="danger" onClick={() => open('remove')} />
              </div>
            )}
          </div>

          <div className="grid">
            <StatCard label="Total quantity" value={asset.totalQuantity} icon="layers" tone="blue" />
            <StatCard label="In stock" value={asset.available} icon="box" tone="green" />
            <StatCard label="Assigned" value={asset.assigned} icon="userCheck" tone="purple" />
          </div>

          <div className="two-col">
            <Card>
              <h3>Details</h3>
              <dl className="details">
                <dt>Category</dt><dd><Link to={`/admin/inventory/category/${asset.categoryId}`}>{asset.categoryName}</Link></dd>
                <dt>Model name</dt><dd>{asset.modelName}</dd>
                <dt>Model number</dt><dd>{asset.modelNumber}</dd>
                <dt>Asset tag</dt><dd>{asset.tag}</dd>
                <dt>Added on</dt><dd>{formatDay(asset.addedDate)}</dd>
                <dt>Stock status</dt><dd><StockBadge available={asset.available} /></dd>
                <dt>Notes</dt><dd>{asset.notes || <span className="muted">—</span>}</dd>
              </dl>
            </Card>

            <Card>
              <h3>Activity</h3>
              <ul className="timeline">
                {events.map((e) => (
                  <li key={e.key}>
                    <strong>{e.text}</strong>
                    <div className="muted">{formatDate(e.at)}{e.note}</div>
                  </li>
                ))}
                <li>
                  <strong>Added to inventory ({asset.totalQuantity} unit(s) now in total)</strong>
                  <div className="muted">{formatDay(asset.addedDate)}</div>
                </li>
              </ul>
            </Card>
          </div>

          <Card>
            <h3>Assigned to</h3>
            {holders.length === 0 ? <p className="muted">Nobody holds this model right now.</p> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Employee</th><th>Employee ID</th><th>Department</th><th>Qty</th><th>Request</th><th>Issued on</th></tr></thead>
                  <tbody>
                    {holders.map((h) => (
                      <tr key={h.id}>
                        <td><strong>{h.employee?.name}</strong></td><td>{h.employee?.employeeId}</td>
                        <td>{h.employee?.department}</td><td>{h.quantity}</td>
                        <td><Link to={`/admin/requests/${h.requestId}`}>#{h.requestId}</Link></td>
                        <td>{formatDate(h.issuedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {modal === 'stock' && (
            <Modal title={`Add stock: ${asset.modelName}`} onClose={() => setModal(null)}>
              {formError && <div className="alert-error">{formError}</div>}
              <form onSubmit={submitStock} noValidate>
                <p className="muted">Use this after buying more units outside the app. Now: {asset.totalQuantity} total, {asset.available} in stock.</p>
                <VendorSelect value={vendorId} onChange={setVendorId} />
                <FormInput label="Units to add" id="units" type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} />
                <div className="modal-actions">
                  <Button text="Cancel" variant="secondary" onClick={() => setModal(null)} />
                  <Button text={busy ? 'Saving...' : 'Add stock'} type="submit" disabled={busy} />
                </div>
              </form>
            </Modal>
          )}

          {modal === 'edit' && (
            <Modal title="Edit asset" onClose={() => setModal(null)}>
              {formError && <div className="alert-error">{formError}</div>}
              <form onSubmit={submitEdit} noValidate>
                <FormInput label="Model name" id="en" value={name} onChange={(e) => setName(e.target.value)} />
                <FormInput label="Model number" id="enum" value={number} onChange={(e) => setNumber(e.target.value)} />
                <FormInput label={`Total quantity (min ${asset.assigned}, the units already assigned)`} id="eq" type="number" min={asset.assigned}
                  value={totalQty} onChange={(e) => setTotalQty(e.target.value)} />
                <div className="field">
                  <label htmlFor="enotes">Notes</label>
                  <textarea id="enotes" rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="modal-actions">
                  <Button text="Cancel" variant="secondary" onClick={() => setModal(null)} />
                  <Button text={busy ? 'Saving...' : 'Save changes'} type="submit" disabled={busy} />
                </div>
              </form>
            </Modal>
          )}

          {modal === 'remove' && (asset.assigned > 0 ? (
            <Modal title="Cannot remove" onClose={() => setModal(null)}>
              <p>{asset.assigned} unit(s) of this model are still assigned to employees, so it cannot be removed.</p>
              <div className="modal-actions"><Button text="OK" onClick={() => setModal(null)} /></div>
            </Modal>
          ) : (
            <ConfirmModal title="Remove asset?" danger confirmText="Remove" busy={busy} onClose={() => setModal(null)} onConfirm={confirmRemove}
              message={`Remove ${asset.modelName} from inventory? Old request history will be kept.`} />
          ))}
        </>
      )}
    </Layout>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import FormInput from '../../components/FormInput'
import useInventoryData from '../../hooks/useInventoryData'
import { getVendors, getPurchases, getVendorReturns, addVendor, returnToVendor } from '../../services/api'

const sum = (rows) => rows.reduce((s, r) => s + r.quantity, 0)

export default function Vendors() {
  const { id } = useParams()
  const { enriched, reload } = useInventoryData()
  const [data, setData] = useState({ vendors: [], purchases: [], returns: [] })
  const [modal, setModal] = useState(null) // { type: 'add' } or { type: 'return', item }
  const [form, setForm] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => Promise.all([getVendors(), getPurchases(), getVendorReturns()])
    .then(([vendors, purchases, returns]) => setData({ vendors, purchases, returns }))
    .catch(() => setMessage('Could not load vendors. Restart "npm run api" and refresh.')), [])
  useEffect(() => { load() }, [load])

  const vendor = data.vendors.find((v) => String(v.id) === id)
  const of = (list, vid) => list.filter((x) => x.vendorId === vid)
  const items = !vendor ? [] : enriched.map((a) => {
    const bought = sum(of(data.purchases, vendor.id).filter((p) => p.assetId === a.id))
    const returned = sum(of(data.returns, vendor.id).filter((r) => r.assetId === a.id))
    return { ...a, bought, returned, returnable: Math.max(0, Math.min(a.available, bought - returned)) }
  }).filter((a) => a.bought > 0)

  const open = (next) => { setForm({ quantity: '1' }); setMessage(''); setModal(next) }
  const field = (key, label, type) => (
    <FormInput label={label} id={key} type={type} value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  )

  async function submit(e) {
    e.preventDefault()
    const text = (k) => (form[k] || '').trim()
    const qty = Number(form.quantity)
    if (modal.type === 'add') {
      if (!text('name')) return setMessage('Enter the vendor name')
      if (data.vendors.some((v) => v.name.toLowerCase() === text('name').toLowerCase())) return setMessage('This vendor already exists')
    } else {
      if (!Number.isInteger(qty) || qty < 1 || qty > modal.item.returnable) return setMessage(`Enter a number from 1 to ${modal.item.returnable}`)
      if (!text('reason')) return setMessage('Enter the reason for the return')
    }
    setBusy(true)
    try {
      if (modal.type === 'add') await addVendor({ name: text('name'), contact: text('contact'), phone: text('phone'), email: text('email') })
      else await returnToVendor({ assetId: modal.item.id, vendorId: vendor.id, quantity: qty, reason: text('reason') })
      setModal(null)
      setMessage('')
      await Promise.all([load(), reload()])
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout>
      {!modal && message && <div className="alert-error">{message}</div>}
      {id && <p><Link to="/admin/vendors" className="back-link">Vendor master</Link></p>}
      <div className="page-head">
        <div>
          <h2>{id ? vendor?.name : 'Vendor master'}</h2>
          {vendor && <p className="muted">{[vendor.contact, vendor.phone, vendor.email].filter(Boolean).join(', ')}</p>}
        </div>
        {!id && <Button text="Add vendor" icon="plus" onClick={() => open({ type: 'add' })} />}
      </div>
      <Card>
        <div className="table-wrap"><table>
          {!id ? (
            <>
              <thead><tr><th>Vendor</th><th>Contact</th><th>Units bought</th><th>Returned</th><th></th></tr></thead>
              <tbody>{data.vendors.map((v) => (
                <tr key={v.id}><td><strong>{v.name}</strong></td><td>{v.contact} {v.phone}</td>
                  <td>{sum(of(data.purchases, v.id))}</td><td>{sum(of(data.returns, v.id))}</td>
                  <td><Link to={`/admin/vendors/${v.id}`}>View assets</Link></td></tr>
              ))}</tbody>
            </>
          ) : (
            <>
              <thead><tr><th>Asset</th><th>Bought</th><th>Returned</th><th>Unused, can return</th><th></th></tr></thead>
              <tbody>{items.map((a) => (
                <tr key={a.id}><td><Link to={`/admin/assets/${a.id}`}>{a.modelName}</Link></td><td>{a.bought}</td><td>{a.returned}</td><td>{a.returnable}</td>
                  <td><Button text="Return to vendor" variant="secondary" small disabled={!a.returnable} onClick={() => open({ type: 'return', item: a })} /></td></tr>
              ))}</tbody>
            </>
          )}
        </table></div>
        {id && !items.length && <p className="muted">Nothing bought from this vendor yet. Pick them when you add an asset or stock.</p>}
      </Card>

      {modal && (
        <Modal title={modal.type === 'add' ? 'Add vendor' : `Return ${modal.item.modelName}`} onClose={() => setModal(null)}>
          {message && <div className="alert-error">{message}</div>}
          <form onSubmit={submit} noValidate>
            {modal.type === 'add'
              ? <>{field('name', 'Vendor name')}{field('contact', 'Contact person')}{field('phone', 'Phone')}{field('email', 'Email', 'email')}</>
              : <>{field('quantity', `Units to return (max ${modal.item.returnable})`, 'number')}{field('reason', 'Reason')}</>}
            <div className="modal-actions">
              <Button text="Cancel" variant="secondary" onClick={() => setModal(null)} />
              <Button text={busy ? 'Saving...' : modal.type === 'add' ? 'Add vendor' : 'Return to vendor'} type="submit" disabled={busy} />
            </div>
          </form>
        </Modal>
      )}
    </Layout>
  )
}

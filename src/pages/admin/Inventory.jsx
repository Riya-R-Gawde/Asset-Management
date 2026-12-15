import { useEffect, useState } from 'react'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import FormInput from '../../components/FormInput'
import Button from '../../components/Button'
import { getAssets, addAsset, updateAsset, removeAsset } from '../../services/api'

// Quantity must be a whole number, 0 or more. Returns an error message or ''.
function checkQuantity(value) {
  if (value === '' || !/^\d+$/.test(String(value))) return 'Quantity must be a whole number, 0 or more'
  return ''
}

export default function Inventory() {
  const [assets, setAssets] = useState([])
  const [error, setError] = useState('')

  // Add form
  const [newName, setNewName] = useState('')
  const [newQty, setNewQty] = useState('')
  const [addErrors, setAddErrors] = useState({})

  // Edit mode: which row is being edited, and its draft values
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editQty, setEditQty] = useState('')
  const [editError, setEditError] = useState('')

  async function loadAssets() {
    try {
      setAssets(await getAssets())
    } catch {
      setError('Server not reachable. Is "npm run api" running?')
    }
  }

  useEffect(() => {
    loadAssets()
  }, [])

  const nameExists = (name, ignoreId) =>
    assets.some((a) => a.name.toLowerCase() === name.trim().toLowerCase() && a.id !== ignoreId)

  async function handleAdd(e) {
    e.preventDefault()
    const errs = {}
    if (!newName.trim()) errs.name = 'Enter an asset name'
    else if (nameExists(newName)) errs.name = 'This asset already exists'
    const qtyError = checkQuantity(newQty)
    if (qtyError) errs.qty = qtyError
    setAddErrors(errs)
    if (Object.keys(errs).length > 0) return

    try {
      await addAsset(newName.trim(), Number(newQty))
      setNewName(''); setNewQty('')
      loadAssets()
    } catch {
      setError('Could not add the asset')
    }
  }

  function startEdit(asset) {
    setEditingId(asset.id)
    setEditName(asset.name)
    setEditQty(String(asset.quantity))
    setEditError('')
  }

  async function saveEdit(id) {
    if (!editName.trim()) return setEditError('Name cannot be empty')
    if (nameExists(editName, id)) return setEditError('This name is already used')
    const qtyError = checkQuantity(editQty)
    if (qtyError) return setEditError(qtyError)

    try {
      await updateAsset(id, { name: editName.trim(), quantity: Number(editQty) })
      setEditingId(null)
      loadAssets()
    } catch {
      setError('Could not save changes')
    }
  }

  async function handleRemove(asset) {
    if (!window.confirm(`Remove ${asset.name}? Old request history will be kept.`)) return
    try {
      await removeAsset(asset.id)
      loadAssets()
    } catch {
      setError('Could not remove the asset')
    }
  }

  return (
    <Layout>
      <h2>Inventory master</h2>
      {error && <div className="alert-error">{error}</div>}

      <Card>
        <h3>Add asset</h3>
        <form className="row-form" onSubmit={handleAdd} noValidate>
          <FormInput label="Asset name" id="newName" value={newName}
            onChange={(e) => setNewName(e.target.value)} error={addErrors.name} />
          <FormInput label="Quantity" id="newQty" type="number" min="0" value={newQty}
            onChange={(e) => setNewQty(e.target.value)} error={addErrors.qty} />
          <Button text="Add" type="submit" />
        </form>
      </Card>

      <Card>
        <h3>Assets</h3>
        {editError && <div className="alert-error">{editError}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Asset</th><th>Quantity</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {assets.length === 0 && (
                <tr><td colSpan="4" className="muted">No assets yet</td></tr>
              )}
              {assets.map((a) => (
                <tr key={a.id}>
                  {editingId === a.id ? (
                    <>
                      <td><input value={editName} onChange={(e) => setEditName(e.target.value)} /></td>
                      <td><input type="number" min="0" value={editQty}
                        onChange={(e) => setEditQty(e.target.value)} style={{ width: 80 }} /></td>
                      <td></td>
                      <td className="actions">
                        <Button text="Save" small onClick={() => saveEdit(a.id)} />
                        <Button text="Cancel" small variant="secondary" onClick={() => setEditingId(null)} />
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{a.name}</td>
                      <td>{a.quantity}</td>
                      <td>
                        {a.quantity > 0
                          ? <span className="badge badge-ok">In stock</span>
                          : <span className="badge badge-out">Out of stock</span>}
                      </td>
                      <td className="actions">
                        <Button text="Edit" small variant="secondary" onClick={() => startEdit(a)} />
                        <Button text="Remove" small variant="danger" onClick={() => handleRemove(a)} />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Layout>
  )
}

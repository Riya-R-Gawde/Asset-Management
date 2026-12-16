import { useState } from 'react'
import { Link } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import FormInput from '../../components/FormInput'
import useInventoryData from '../../hooks/useInventoryData'
import { addCategory, updateCategory } from '../../services/api'

// Category master: the list of categories shown in the "Add new asset" dropdown.
export default function Categories() {
  const { loading, error, categories, enriched, reload } = useInventoryData()
  const [name, setName] = useState('')
  const [addError, setAddError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [msg, setMsg] = useState({ type: '', text: '' })

  const active = categories.filter((c) => c.isActive)
  const modelsIn = (id) => enriched.filter((a) => a.categoryId === id && a.isActive)
  const nameUsed = (n, ignoreId) =>
    categories.some((c) => c.id !== ignoreId && c.name.toLowerCase() === n.trim().toLowerCase())

  async function handleAdd(e) {
    e.preventDefault()
    if (!name.trim()) return setAddError('Enter a category name')
    if (nameUsed(name)) return setAddError('This category already exists')
    setAddError('')
    try {
      await addCategory(name.trim())
      setMsg({ type: 'ok', text: `Category "${name.trim()}" added` })
      setName('')
      reload()
    } catch {
      setAddError('Could not add the category')
    }
  }

  async function saveEdit(c) {
    if (!editName.trim()) return setMsg({ type: 'err', text: 'Name cannot be empty' })
    if (nameUsed(editName, c.id)) return setMsg({ type: 'err', text: 'This name is already used' })
    try {
      await updateCategory(c.id, { name: editName.trim() })
      setEditingId(null)
      setMsg({ type: 'ok', text: 'Category renamed' })
      reload()
    } catch {
      setMsg({ type: 'err', text: 'Could not save changes' })
    }
  }

  async function disable(c) {
    if (modelsIn(c.id).length > 0) return setMsg({ type: 'err', text: `"${c.name}" still has models. Remove them first.` })
    if (!window.confirm(`Disable the category "${c.name}"?`)) return
    try {
      await updateCategory(c.id, { isActive: false })
      setMsg({ type: 'ok', text: `Category "${c.name}" disabled` })
      reload()
    } catch {
      setMsg({ type: 'err', text: 'Could not disable the category' })
    }
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>Category master</h2>
          <p className="muted">Categories appear in the dropdown when adding an asset and when employees raise a request.</p>
        </div>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {msg.text && <div className={msg.type === 'ok' ? 'alert-success' : 'alert-error'}>{msg.text}</div>}
      {loading && <p className="muted">Loading…</p>}

      <Card>
        <h3>Add category</h3>
        <form className="row-form" onSubmit={handleAdd} noValidate>
          <FormInput label="Category name" id="catName" value={name} onChange={(e) => setName(e.target.value)}
            error={addError} placeholder="e.g. Tablet" />
          <Button text="Add category" icon="plus" type="submit" />
        </form>
      </Card>

      <Card>
        <h3>Categories ({active.length})</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Category</th><th>Models</th><th>Total units</th><th>Actions</th></tr></thead>
            <tbody>
              {active.map((c) => {
                const models = modelsIn(c.id)
                return (
                  <tr key={c.id}>
                    {editingId === c.id ? (
                      <>
                        <td><input value={editName} onChange={(e) => setEditName(e.target.value)} /></td>
                        <td>{models.length}</td><td>{models.reduce((s, a) => s + a.totalQuantity, 0)}</td>
                        <td className="actions">
                          <Button text="Save" small onClick={() => saveEdit(c)} />
                          <Button text="Cancel" small variant="secondary" onClick={() => setEditingId(null)} />
                        </td>
                      </>
                    ) : (
                      <>
                        <td><Link to={`/admin/inventory/category/${c.id}`}><strong>{c.name}</strong></Link></td>
                        <td>{models.length}</td><td>{models.reduce((s, a) => s + a.totalQuantity, 0)}</td>
                        <td className="actions">
                          <Button text="Rename" small variant="secondary" icon="edit" onClick={() => { setEditingId(c.id); setEditName(c.name) }} />
                          <Button text="Disable" small variant="danger" onClick={() => disable(c)} />
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </Layout>
  )
}

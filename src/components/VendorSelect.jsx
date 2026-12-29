import { useEffect, useState } from 'react'
import { getVendors } from '../services/api'

export default function VendorSelect({ value, onChange, error }) {
  const [vendors, setVendors] = useState([])
  useEffect(() => { getVendors().then(setVendors).catch(() => {}) }, [])
  return (
    <div className="field">
      <label htmlFor="vendor">Vendor</label>
      <select id="vendor" value={value} onChange={(e) => onChange(e.target.value)} className={error ? 'has-error' : ''}>
        <option value="">Select a vendor</option>
        {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select>
      {error && <span className="error-text">{error}</span>}
    </div>
  )
}

// Label + input + error message in one piece.
export default function FormInput({ label, id, type = 'text', value, onChange, error, placeholder, min, max, disabled }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type={type} value={value} onChange={onChange} placeholder={placeholder}
        min={min} max={max} disabled={disabled} className={error ? 'has-error' : ''}
      />
      {error && <span className="error-text">{error}</span>}
    </div>
  )
}

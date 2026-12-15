// Label + input + error message in one piece.
export default function FormInput({ label, id, type = 'text', value, onChange, error, placeholder, min }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        className={error ? 'has-error' : ''}
      />
      {error && <span className="error-text">{error}</span>}
    </div>
  )
}

// A reusable button. Props = the "settings" you pass in from outside.
// variant: 'primary' | 'secondary' | 'danger'
export default function Button({ text, onClick, type = 'button', variant = 'primary', small = false, disabled = false }) {
  const classes = `btn btn-${variant}${small ? ' btn-small' : ''}`
  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled}>
      {text}
    </button>
  )
}

import Icon from './Icon'

// A reusable button. Props = the "settings" you pass in from outside.
// variant: 'primary' | 'secondary' | 'danger'      icon: optional icon name
export default function Button({ text, onClick, type = 'button', variant = 'primary', small = false, disabled = false, icon }) {
  const classes = `btn btn-${variant}${small ? ' btn-small' : ''}`
  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled}>
      {icon && <Icon name={icon} size={small ? 14 : 16} />}
      {text}
    </button>
  )
}

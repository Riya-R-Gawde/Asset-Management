import Modal from './Modal'
import Button from './Button'

export default function ConfirmModal({ title, message, confirmText = 'Confirm', danger = false, busy = false, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p>{message}</p>
      <div className="modal-actions">
        <Button text="Cancel" variant="secondary" onClick={onClose} />
        <Button text={busy ? 'Please wait...' : confirmText} variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy} />
      </div>
    </Modal>
  )
}

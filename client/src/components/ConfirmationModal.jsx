import { AlertTriangle, ShieldAlert, Info } from 'lucide-react';

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning', 
  hasInput = false,
  inputLabel = '',
  inputPlaceholder = '',
  inputValue = '',
  onInputChange,
  children,
}) => {
  if (!isOpen) return null;

  const getHeaderClass = () => {
    switch (type) {
      case 'danger':
        return 'contract-modal-header confirm-modal-header-danger';
      case 'warning':
        return 'contract-modal-header confirm-modal-header-warning';
      default:
        return 'contract-modal-header confirm-modal-header-info';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <ShieldAlert size={22} />;
      case 'warning':
        return <AlertTriangle size={22} />;
      default:
        return <Info size={22} />;
    }
  };

  const getConfirmButtonClass = () => {
    switch (type) {
      case 'danger':
        return 'btn btn-danger btn-sm';
      case 'warning':
        return 'btn btn-gold btn-sm';
      default:
        return 'btn btn-gold btn-sm';
    }
  };

  return (
    <div className="contract-modal-overlay" onClick={onClose}>
      <div className="contract-modal shift-modal confirm-modal-wrap" onClick={(e) => e.stopPropagation()}>
        <div className={getHeaderClass()}>
          <h3 className="confirm-modal-title">
            {getIcon()} {title}
          </h3>
          <button type="button" className="contract-modal-close-btn" onClick={onClose}>×</button>
        </div>
        <div className="confirm-modal-body-content">
          <p className="confirm-modal-message">
            {message}
          </p>
          {children}
          {hasInput && (
            <div className="input-group confirm-modal-input-wrap">
              {inputLabel && <label className="input-label">{inputLabel}</label>}
              <input
                type="text"
                value={inputValue}
                onChange={(e) => onInputChange(e.target.value)}
                className="input w-full"
                placeholder={inputPlaceholder}
              />
            </div>
          )}
        </div>
        <div className="confirm-modal-footer">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>{cancelText}</button>
          <button 
            type="button" 
            className={getConfirmButtonClass()} 
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;

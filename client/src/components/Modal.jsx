import { useEffect, useRef, useCallback } from "react";
import { X } from "lucide-react";

const Modal = ({ isOpen, onClose, title, children, className = "" }) => {
  const overlayRef = useRef(null);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-150"
        onClick={onClose}
      />
      <div
        ref={overlayRef}
        className={`relative w-full max-w-md mx-4 rounded-2xl border border-border bg-surface shadow-soft p-6 ${className}`}
      >
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h3 id="modal-title" className="text-lg font-semibold text-ink">
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-muted-ink hover:bg-ivory hover:text-ink transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-brass"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

export default Modal;

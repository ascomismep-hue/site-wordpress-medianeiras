import { useEffect, useRef } from "react";

export default function AccessibleDialog({ label, onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const origem = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (origem instanceof HTMLElement && origem.isConnected) origem.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto bg-transparent p-0 backdrop:bg-black/65"
    >
      {children}
    </dialog>
  );
}

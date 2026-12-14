import { useEffect, useRef, type ReactNode } from 'react';

/**
 * A modal dialog on the native <dialog> element (focus trap, Esc, backdrop come from the browser). Focus goes to the
 * first field when it opens and returns to the opener when it closes (design-system dialog, NFR-013).
 */
export function Dialog({ title, onClose, children, label }: { title: string; onClose: () => void; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('input,select,textarea,button.primary,button')?.focus();
    return () => {
      dialog.close();
      opener?.focus?.();
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dlg-title" data-testid={label ?? 'dialog'} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id="dlg-title">{title}</h2>
      {children}
    </dialog>
  );
}

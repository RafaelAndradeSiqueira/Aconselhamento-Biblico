import { useEffect, useRef, type ReactNode } from 'react';

export function ConfirmDialog(props: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;
    if (props.open && !dialog.open) dialog.showModal();
    if (!props.open && dialog.open) dialog.close();
  }, [props.open]);

  return (
    <dialog ref={ref} className="dialogo" onCancel={props.onCancel} aria-labelledby="dialogo-titulo">
      <h2 id="dialogo-titulo">{props.title}</h2>
      {props.children}
      <div className="dialogo__acoes">
        <button type="button" className="botao botao--contorno" onClick={props.onCancel}>
          Cancelar
        </button>
        <button type="button" className="botao botao--perigo" disabled={props.busy} onClick={props.onConfirm}>
          {props.confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export function Modal({title, closeLabel, onClose, children}: {title:string;closeLabel:string;onClose:()=>void;children:ReactNode}) {
  const headingId=useId();
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current;el?.showModal();return()=>el?.close();},[]);
  return <dialog aria-labelledby={headingId} ref={ref} className="modal" onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="modal-header"><h2 id={headingId}>{title}</h2><button className="icon-button" aria-label={closeLabel} onClick={onClose}><X size={22}/></button></div>
    {children}
  </dialog>;
}

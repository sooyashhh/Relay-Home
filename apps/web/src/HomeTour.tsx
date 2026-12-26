import { useEffect, useRef, type ReactNode } from 'react';

const paths = {
  home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',
  activity:'M3 12h4l3-8 4 16 3-8h4',
  phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 18h2',
  laptop:'M4 16V5h16v11M2 19h20',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  moon:'M20.5 14.4a9 9 0 0 1-11-11A9 9 0 1 0 20.5 14.4Z',
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  chevron:'M9 6l6 6-6 6',
  alert:'M10.5 4a1.7 1.7 0 0 1 3 0l8 14Q23 21 20 21H4q-3 0-1.5-3zM12 9v5m0 3v.1',
  cube: 'M2 7 12 2l10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10',
  smoke: 'M4 20h16M6 16C1 10 12 10 7 5m5 11C6 10 18 9 12 2m6 14c-4-4 4-6 1-10',
  panel:'M14 2 4 14h7l-1 8L20 9h-7Z',
  shelf:'M4 21V4l13-2v19M2 21h20M12 12h.1M17 6h3v15',
  plan:'M3 3h18v18H3ZM3 12h7V3m0 9v3m4-3h7',
  fit:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  left:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  right:'M21 4v6h-6m6 0a9 9 0 1 0-2 8',
  play:'M6 3v18l14-9Z',pause:'M8 4v16m8-16v16',
  people:'M16 21v-2a6 6 0 0 0-12 0v2M6 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0m11-3a4 4 0 0 1 0 7m1 3q4 2 3 7',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  close:'M6 6l12 12M6 18 18 6',
  trail:'M5 19h11a4 4 0 0 0 0-8H8a3 3 0 0 1 0-6h11M16 2l3 3-3 3',
};
export function Icon({name,size=19}:{name:keyof typeof paths;size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"><path d={paths[name]}/></svg>;
}

export function HomeTour({children,close,review}:{children:ReactNode;close:()=>void;review?:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={dialog} className="tour" aria-label="Explore the apartment" onCancel={close}>
    <div className="tour-top"><strong><Icon name="cube"/> {review?'Saved run':'Apartment inspector'}
      {review&&<code title={review}>{review.slice(0,8)}</code>}</strong>
      <button onClick={close}>{review?'Back to plan':'Back to live view'} <Icon name="close" size={16}/></button>
    </div>
    {children}
  </dialog>;
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { onWait } from './wait';

export default function WaitHost() {
  const [on, setOn] = useState(false);
  useEffect(() => onWait(setOn), []);
  if (!on) return null;
  return createPortal(
    <div className="kiva-wait" role="status" aria-label="Chargement">
      <div><span style={{ background: '#B5543A', animationDelay: '0s' }} /><span style={{ background: '#EA6122', animationDelay: '.15s' }} /><span style={{ background: '#DE9F45', animationDelay: '.3s' }} /></div>
    </div>,
    document.body,
  );
}

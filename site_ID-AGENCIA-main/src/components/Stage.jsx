import { useEffect, useRef } from 'react';
import { montar } from '../stage.js';

export default function Stage() {
  const ref = useRef(null);
  useEffect(() => montar(ref.current), []);
  return <canvas ref={ref} className="palco" aria-hidden="true" />;
}

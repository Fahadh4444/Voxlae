'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type PreviewDevice = 'phone' | 'desktop';
const DESKTOP_WIDTH = 1280;
const DESKTOP_HEIGHT = 800;

/** A real 1280px-wide laptop viewport, scaled down to fit the space available. */
function DesktopViewport({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 1, width: DESKTOP_WIDTH });
  useLayoutEffect(() => {
    const element = outer.current; if (!element) return;
    // Narrower than a laptop: scale a 1280px page down. Wider: show the page at its real size.
    const measure = () => { const available = element.clientWidth; setSize({ scale: Math.min(1, available / DESKTOP_WIDTH), width: Math.max(DESKTOP_WIDTH, available) }); };
    measure();
    const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={outer} className="st-desktop-viewport" style={{ height: DESKTOP_HEIGHT * size.scale }}>
    <div className="st-desktop-viewport__screen" style={{ width: size.width, height: DESKTOP_HEIGHT, transform: `scale(${size.scale})` }}>{children}</div>
  </div>;
}

export function PreviewFrame({ device, address, children }: { device: PreviewDevice; address: string; children: ReactNode }) {
  if (device === 'phone') return <div className="st-device st-device--phone"><div className="st-device__screen">{children}</div></div>;
  return <div className="st-device st-device--desktop">
    <div className="st-device__bar" aria-hidden="true"><span className="st-device__dots"><i /><i /><i /></span><span className="st-device__address">{address}</span></div>
    <DesktopViewport>{children}</DesktopViewport>
  </div>;
}

export function DeviceToggle({ device, onChange }: { device: PreviewDevice; onChange: (device: PreviewDevice) => void }) {
  return <div className="st-segmented" role="group" aria-label="Preview size">
    {(['phone', 'desktop'] as const).map(option => <button key={option} type="button" aria-pressed={device === option} onClick={() => onChange(option)}>{option === 'phone' ? 'Phone' : 'Desktop'}</button>)}
  </div>;
}

/** Full-size preview with a phone/desktop switch. `device` null means closed. */
export function StorePreviewDialog({ device, onDevice, onClose, address, children }: { device: PreviewDevice | null; onDevice: (device: PreviewDevice) => void; onClose: () => void; address: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current; if (!element) return;
    if (device && !element.open) element.showModal();
    if (!device && element.open) element.close();
  }, [device]);
  return <dialog ref={dialog} className={`st-preview-dialog st-preview-dialog--${device || 'phone'}`} aria-labelledby="store-preview-title" onClose={onClose}>
    <div className="st-preview-dialog__head">
      <strong id="store-preview-title">Preview</strong>
      <DeviceToggle device={device || 'phone'} onChange={onDevice} />
      <button type="button" className="st-preview-dialog__close" onClick={onClose} aria-label="Close preview">✕</button>
    </div>
    <div className="st-preview-dialog__body">{device && <PreviewFrame device={device} address={address}>{children}</PreviewFrame>}</div>
  </dialog>;
}

import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import { useContent, Reveal, SectionLabel } from '../lib';
import { bodyAreas } from '../../shared/content';
import './body-explorer.css';

const BodyModel3D = lazy(() => import('./BodyModel3D'));

class ModelBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function canRender3D() {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.innerWidth < 1024) return false;
  const device = navigator as Navigator & { deviceMemory?: number };
  if ((device.deviceMemory && device.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { powerPreference: 'low-power' }) || canvas.getContext('webgl', { powerPreference: 'low-power' });
    const available = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return available;
  } catch {
    return false;
  }
}

const silhouette = 'M120 16c-21 0-30 17-29 39 1 18 10 29 17 35v19c-18 9-36 8-44 24-8 19-12 49-15 72-4 26-13 46-15 65l-9 57c-2 8-3 21 1 27 3 5 7 2 9-5l4-18c0 12 0 23 4 22 5-1 5-22 7-30l18-54c5-13 7-32 12-49 3 22 10 42 9 62-2 29-13 45-10 73 2 34 9 62 13 92 1 19-2 30 1 45 3 25 7 55 8 76l-8 26c-4 11-14 19-11 24 3 6 30 4 34 0 4-7 1-20 2-28l2-71 1-44 1-73 1-18 1 18 1 73 1 44 2 71c1 8-2 21 2 28 4 4 31 6 34 0 3-5-7-13-11-24l-8-26c1-21 5-51 8-76 3-15 0-26 1-45 4-30 11-58 13-92 3-28-8-44-10-73-1-20 6-40 9-62 5 17 7 36 12 49l18 54c2 8 2 29 7 30 4 1 4-10 4-22l4 18c2 7 6 10 9 5 4-6 3-19 1-27l-9-57c-2-19-11-39-15-65-3-23-7-53-15-72-8-16-26-15-44-24V90c7-6 16-17 17-35 1-22-8-39-29-39Z';

function SvgBody({ selected, onSelect, back }: { selected: string; onSelect: (name: string) => void; back: boolean }) {
  return <div className="explorer-svg-stage" aria-label={`Interactive body, ${back ? 'back' : 'front'} view`}>
    <svg className="explorer-svg" viewBox="0 0 240 600" role="img" aria-label="Stylized human body silhouette">
      <defs><linearGradient id="explorer-fill" x1="0" x2="1"><stop stopColor="#d8d8d8"/><stop offset=".48" stopColor="#f6f6f6"/><stop offset="1" stopColor="#bcbcbc"/></linearGradient></defs>
      <path d={silhouette} fill="url(#explorer-fill)" stroke="#9d9d9d" strokeWidth="1.2"/>
      <g stroke="#aaa" strokeWidth=".8" fill="none" opacity=".8">
        {back ? <><path d="M120 106v176M77 139q19 2 29 45M163 139q-19 2-29 45M88 276q32 20 64 0M87 307q15 28 33 12 18 16 33-12"/><path d="M114 135h12m-12 18h12m-12 18h12m-12 18h12m-12 18h12m-12 18h12m-12 18h12"/></> : <><path d="M101 112q19 16 38 0M82 147q16-9 35 0m6 0q19-9 35 0M120 133v100M99 188q20 9 42 0M99 213q20 9 42 0M102 242q18 9 36 0M89 277l31 35 31-35"/><ellipse cx="120" cy="250" rx="1" ry="3"/></>}
      </g>
    </svg>
    {bodyAreas.filter(a => back ? ['Neck','Shoulders','Upper Back','Lower Back','Elbow','Wrist','Hip','Knee','Ankle','Foot'].includes(a.name) : !['Upper Back','Lower Back'].includes(a.name)).map(area =>
      <button key={area.name} type="button" className={`explorer-point${selected === area.name ? ' is-active' : ''}`} style={{ left: `${area.x}%`, top: `${area.y}%` }} aria-label={`Select ${area.name}`} aria-pressed={selected === area.name} onClick={() => onSelect(area.name)}><span className="explorer-point-core"/>{selected === area.name && <span className="explorer-point-name">{area.name}</span>}</button>
    )}
  </div>;
}

export default function BodyExplorer() {
  const { clinic } = useContent();
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [mode, setMode] = useState<'3d'|'svg'>(() => canRender3D() ? '3d' : 'svg');
  const [selected, setSelected] = useState('Knee');
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [duration, setDuration] = useState('');
  const [impact, setImpact] = useState('');
  const [modelFailed, setModelFailed] = useState(false);
  const area = bodyAreas.find(item => item.name === selected)!;
  const back = Math.cos(angle * Math.PI / 180) < 0;

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || !('IntersectionObserver' in window)) { setNear(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: '250px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function selectArea(name: string) {
    setSelected(name);
    const preferred = name === 'Upper Back' || name === 'Lower Back' ? 180 : 0;
    setAngle(current => preferred + 360 * Math.round((current - preferred) / 360));
  }

  const message = `Hello MS Physio Hub, I would like to discuss ${selected.toLowerCase()} discomfort${duration ? ` (${duration.toLowerCase()})` : ''}${impact ? `. It affects my movement ${impact.toLowerCase()}` : ''}. I understand this is not a diagnosis and would like to ask about an assessment.`;
  const whatsapp = `https://wa.me/${clinic.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

  return <section className="body-explorer section" id="body" ref={sectionRef} aria-labelledby="body-explorer-title">
    <div className="explorer-heading"><Reveal variant="mask"><SectionLabel number="03">LISTEN TO YOUR BODY</SectionLabel><h2 id="body-explorer-title">Where does<br/><em>it hurt?</em></h2></Reveal><Reveal><p>Explore movement, pinpoint an area of concern, and take the next step toward a personal assessment.</p><span className="explorer-kicker">INTERACTIVE BODY EXPLORER <span>·</span> NO DIAGNOSIS</span></Reveal></div>
    <div className="explorer-layout">
      <div className="explorer-stage-wrap">
        <div className="explorer-stage" aria-label="Body explorer">
          <div className="explorer-stage-grid" aria-hidden="true"/>
          <div className="explorer-stage-top"><span>MS / HUMAN MOVEMENT</span><span>{mode === '3d' && near && !modelFailed ? 'INTERACTIVE 3D' : 'ACCESSIBLE 2D'}</span></div>
          {mode === '3d' && near && !modelFailed ? <ModelBoundary onFailure={() => setModelFailed(true)}><Suspense fallback={<SvgBody selected={selected} onSelect={selectArea} back={back}/>}><BodyModel3D selected={selected} onSelect={selectArea} angle={angle} onAngleChange={setAngle} zoom={zoom} onFailure={() => setModelFailed(true)}/></Suspense></ModelBoundary> : <SvgBody selected={selected} onSelect={selectArea} back={back}/>}
          <div className="explorer-stage-bottom"><span>{back ? 'POSTERIOR' : 'ANTERIOR'} / {Math.round(((angle % 360) + 360) % 360)}°</span><span>{mode === '3d' && !modelFailed ? 'DRAG TO ROTATE' : 'SELECT AN AREA'}</span></div>
        </div>
        <div className="explorer-controls" aria-label="Explorer controls">
          <div className="explorer-view-controls"><button type="button" onClick={() => setAngle(a => 360 * Math.round(a / 360))} aria-pressed={!back}>Front</button><button type="button" onClick={() => setAngle(a => 180 + 360 * Math.round((a - 180) / 360))} aria-pressed={back}>Back</button><button type="button" className="explorer-icon-button" aria-label={mode === 'svg' || modelFailed ? 'Switch body view' : 'Rotate body ninety degrees'} onClick={() => setAngle(a => mode === 'svg' || modelFailed ? (Math.cos(a * Math.PI / 180) < 0 ? 0 : 180) : a + 90)}><RotateCcw size={16}/></button></div>
          <div className="explorer-view-controls"><button type="button" className="explorer-icon-button" aria-label="Zoom out" disabled={mode === 'svg' || modelFailed || zoom <= .8} onClick={() => setZoom(z => Math.max(.8, +(z-.15).toFixed(2)))}><Minus size={16}/></button><span className="explorer-zoom-value">{Math.round(zoom*100)}%</span><button type="button" className="explorer-icon-button" aria-label="Zoom in" disabled={mode === 'svg' || modelFailed || zoom >= 1.45} onClick={() => setZoom(z => Math.min(1.45, +(z+.15).toFixed(2)))}><Plus size={16}/></button></div>
        </div>
        {mode === '3d' && <button className="explorer-switch" type="button" onClick={() => setMode('svg')}>Use simple 2D view</button>}
      </div>
      <div className="explorer-panel">
        <div className="explorer-panel-header"><span>01 / SELECT AN AREA</span><span>YOUR BODY, YOUR STORY</span></div>
        <div className="explorer-area-list" role="group" aria-label="Choose an area of concern">{bodyAreas.map((item, index) => <button key={item.name} type="button" aria-pressed={selected === item.name} onClick={() => selectArea(item.name)}><span>{String(index+1).padStart(2,'0')}</span><strong>{item.name}</strong><ArrowRight size={15}/></button>)}</div>
        <div className="explorer-assessment" aria-live="polite"><span className="explorer-overline">02 / PERSONAL CONTEXT</span><h3>{selected}<em> / starting point</em></h3><p>{area.text}</p><fieldset><legend>How long have you noticed it? <span>Optional</span></legend><div className="explorer-choice-row">{['Just started','A few weeks','Longer'].map(value => <button key={value} type="button" aria-pressed={duration === value} onClick={() => setDuration(d => d === value ? '' : value)}>{value}</button>)}</div></fieldset><fieldset><legend>How much does it affect your movement? <span>Optional</span></legend><div className="explorer-choice-row">{['A little','Somewhat','A lot'].map(value => <button key={value} type="button" aria-pressed={impact === value} onClick={() => setImpact(i => i === value ? '' : value)}>{value}</button>)}</div></fieldset><div className="explorer-actions"><Link className="explorer-book" to="/book">Request an appointment <ArrowRight size={18}/></Link><a className="explorer-whatsapp" href={whatsapp} target="_blank" rel="noreferrer">Discuss on WhatsApp <MessageCircle size={17}/></a></div><p className="explorer-disclaimer">This explorer is a conversation starter, not a medical diagnosis. Your answers stay on this page unless you choose to share them through WhatsApp. A clinician can assess your needs.</p></div>
      </div>
    </div>
  </section>;
}

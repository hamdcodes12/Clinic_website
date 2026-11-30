import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { bodyAreas } from '../../shared/content';

type Props = {
  selected: string;
  onSelect: (name: string) => void;
  angle: number;
  onAngleChange: (angle: number) => void;
  zoom: number;
  onFailure: () => void;
};

type Point = { x: number; y: number; visible: boolean };

export default function BodyModel3D({ selected, onSelect, angle, onAngleChange, zoom, onFailure }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{ camera: THREE.OrthographicCamera; render: () => void; request: () => void } | null>(null);
  const targetAngle = useRef(angle);
  const start = useRef<{ x: number; angle: number } | null>(null);
  const [points, setPoints] = useState<Record<string, Point>>({});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); }
    catch { onFailure(); return; }

    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);
    const camera = new THREE.OrthographicCamera(-3.3, 3.3, 3.3, -3.3, .1, 30);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, .7); rim.position.set(4, 2, -5); scene.add(rim);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: 1, metalness: 0 });
    const draco = new DRACOLoader().setDecoderPath('/models/draco/').setDecoderConfig({ type: 'wasm' });
    const loader = new GLTFLoader().setDRACOLoader(draco);
    let body: THREE.Group | null = null;
    const anchors: Record<string, THREE.Vector3> = {};
    let width = 1, height = 1, frame = 0, disposed = false, visible = true;
    group.rotation.y = angle * Math.PI / 180;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width)); height = Math.max(1, Math.floor(rect.height));
      const aspect = width / height;
      camera.left = -3.3 * aspect; camera.right = 3.3 * aspect;
      camera.top = 3.3; camera.bottom = -3.3;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.25 : 1.5));
      renderer.setSize(width, height, false);
      render();
    }

    function render() {
      if (disposed || !visible || !body) return;
      group.updateMatrixWorld(true);
      renderer.render(scene, camera);
      const next: Record<string, Point> = {};
      const showingFront = Math.cos(group.rotation.y) >= 0;
      for (const [name, local] of Object.entries(anchors)) {
        const world = group.localToWorld(local.clone());
        const projected = world.clone().project(camera);
        next[name] = {
          x: (projected.x + 1) * 50,
          y: (1 - projected.y) * 50,
          visible: (name === 'Upper Back' || name === 'Lower Back' ? !showingFront : showingFront) && projected.x > -.9 && projected.x < .9 && projected.y > -.91 && projected.y < .91,
        };
      }
      setPoints(next);
    }

    function tick() {
      frame = 0;
      const goal = targetAngle.current * Math.PI / 180;
      const delta = goal - group.rotation.y;
      group.rotation.y += Math.abs(delta) < .004 ? delta : delta * .22;
      render();
      if (Math.abs(delta) >= .004) request();
    }
    function request() { if (!frame && visible && !disposed) frame = requestAnimationFrame(tick); }

    loader.load('/models/human-body-cc0.glb', gltf => {
      if (disposed) return;
      body = gltf.scene;
      body.traverse(object => { if (object instanceof THREE.Mesh) { object.material = bodyMaterial; object.frustumCulled = true; } });
      const box = new THREE.Box3().setFromObject(body);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 5.48 / size.y;
      body.scale.setScalar(scale);
      body.position.copy(center).multiplyScalar(-scale);
      group.add(body);
      const currentRotation = group.rotation.y;
      group.rotation.y = 0;
      group.updateMatrixWorld(true);

      // Project each hotspot onto the actual skin mesh, from the front or back.
      const halfWidth = size.x * scale / 2;
      const candidates: Record<string, [number, number, boolean]> = {
        Neck: [0, 2.0, true], Shoulders: [halfWidth * .38, 1.65, true],
        'Upper Back': [0, 1.18, false], 'Lower Back': [0, .3, false],
        Elbow: [halfWidth * .70, .92, true], Wrist: [halfWidth * .86, .53, true],
        Hip: [.3, -.05, true], Knee: [.34, -1.12, true],
        Ankle: [.34, -2.36, true], Foot: [.34, -2.64, true],
      };
      const raycaster = new THREE.Raycaster();
      for (const [name, [x, y, front]] of Object.entries(candidates)) {
        raycaster.set(new THREE.Vector3(x, y, front ? 5 : -5), new THREE.Vector3(0, 0, front ? -1 : 1));
        const hit = raycaster.intersectObject(body, true)[0];
        anchors[name] = hit ? hit.point.add(new THREE.Vector3(0, 0, front ? .035 : -.035)) : new THREE.Vector3(x, y, front ? .3 : -.3);
      }
      group.rotation.y = currentRotation;
      resize();
      request();
    }, undefined, () => { if (!disposed) onFailure(); });

    const observer = new ResizeObserver(resize); observer.observe(canvas);
    const visibility = new IntersectionObserver(entries => { visible = !!entries[0]?.isIntersecting; if (visible) { render(); request(); } });
    visibility.observe(canvas);
    const contextLost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener('webglcontextlost', contextLost);
    sceneRef.current = { camera, render, request };
    resize();
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); visibility.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      body?.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      bodyMaterial.dispose(); draco.dispose(); renderer.dispose(); sceneRef.current = null;
    };
  }, []);

  useEffect(() => { targetAngle.current = angle; sceneRef.current?.request(); }, [angle]);
  useEffect(() => { const scene = sceneRef.current; if (scene) { scene.camera.zoom = zoom; scene.camera.updateProjectionMatrix(); scene.render(); } }, [zoom]);

  return <div className="explorer-three-stage">
    <canvas ref={canvasRef} aria-hidden="true" onPointerDown={event => { start.current = { x: event.clientX, angle }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { if (start.current) onAngleChange(start.current.angle + (event.clientX - start.current.x) * .52); }} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}/>
    {bodyAreas.map(area => { const point = points[area.name]; return point?.visible && <button key={area.name} type="button" className={`explorer-point${selected === area.name ? ' is-active' : ''}`} style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-label={`Select ${area.name}`} aria-pressed={selected === area.name} onClick={() => onSelect(area.name)}><span className="explorer-point-core"/>{selected === area.name && <span className="explorer-point-name">{area.name}</span>}</button>; })}
  </div>;
}

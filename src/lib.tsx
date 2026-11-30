import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import type { Content } from '../shared/content';
export type PublicContent = Omit<Content, 'notifications'> & { conciergeAI?: boolean };
export const ContentContext = createContext<PublicContent | null>(null);
export function useContent() {
  const c = useContext(ContentContext);
  if (!c) throw new Error('Content unavailable');
  return c;
}
export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result;
}
export function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'rise',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: 'rise' | 'mask' | 'image';
}) {
  const reduce = useReducedMotion();
  const hidden = variant === 'mask'
    ? { opacity: 0, y: 30, maskSize: '100% 0%' }
    : variant === 'image'
      ? { opacity: 0, y: 34, scale: 1.025 }
      : { opacity: 0, y: 28 };
  const shown = variant === 'mask'
    ? { opacity: 1, y: 0, maskSize: '100% 100%' }
    : variant === 'image'
      ? { opacity: 1, y: 0, scale: 1 }
      : { opacity: 1, y: 0 };
  return (
    <motion.div
      className={className}
      style={variant === 'mask' ? { maskImage: 'linear-gradient(#000, #000)', maskRepeat: 'no-repeat' } : undefined}
      initial={reduce ? false : hidden}
      whileInView={shown}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: variant === 'mask' ? 0.95 : 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`brand ${light ? 'brand-light' : ''}`}>
      <img
        src="/images/logo.png"
        alt="MS Physio Hub logo"
        className="brand-logo-img"
        style={{ width: '43px', height: '43px', objectFit: 'contain', borderRadius: '50%', background: light ? 'transparent' : 'transparent' }}
      />
      <span>
        <strong>MS PHYSIO HUB</strong>
        <small>MOVE BETTER. LIVE BETTER.</small>
      </span>
    </span>
  );
}
export function SectionLabel({ children, number }: { children: ReactNode; number?: string }) {
  return (
    <div className="section-label">
      {number && <span>{number}</span>}
      <i />
      {children}
    </div>
  );
}
export function Arrow({ size = 18 }: { size?: number }) {
  return <ArrowUpRight size={size} strokeWidth={1.4} aria-hidden="true" />;
}
export function Picture({
  src,
  alt,
  className = '',
  eager = false,
  sizes = '(max-width: 700px) 100vw, 55vw',
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  sizes?: string;
}) {
  const local = /^\/images\/stock\/[a-z-]+\.webp$/.test(src);
  const hero = src === '/images/stock/hero-connection.webp';
  return (
    <img
      src={src}
      srcSet={local ? `${src.replace('.webp', '-small.webp')} ${hero ? 900 : 720}w, ${src} ${hero ? 2400 : 1800}w` : undefined}
      sizes={sizes}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
    />
  );
}
export function Modal({
  children,
  title,
  onClose,
  className = '',
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab') {
        const elements = ref.current?.querySelectorAll<HTMLElement>(
          'button,a,input,select,textarea,[tabindex="0"]',
        );
        if (!elements?.length) return;
        const first = elements[0],
          last = elements[elements.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', key);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className={`modal-overlay ${className}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-shell"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog">
          <X />
        </button>
        {children}
      </div>
    </div>
  );
}
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
export function formatDate(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
export function useAsyncAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  X,
  Phone,
  MapPin,
  Instagram,
  ArrowRight,
  Send,
  Plus,
  MessageCircle,
} from 'lucide-react';
import { Logo, Arrow, useContent, api, Modal } from './lib';
const navigation = [
  ['Home', '/'],
  ['About Us', '/about'],
  ['Our Philosophy', '/#philosophy'],
  ['Treatments', '/#treatments'],
  ['Our Specialists', '/#specialists'],
  ['Gallery', '/#gallery'],
  ['Contact', '/#contact'],
];
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false),
    [open, setOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => setOpen(false), [location]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={`site-header site-header--apex ${isHome ? 'on-home' : ''} ${scrolled ? 'is-scrolled' : ''}`}>
        <Link className="apex-brand-link" to="/" aria-label="MS Physio Hub home">
          <Logo light={isHome} />
        </Link>
        <nav className="desktop-nav apex-nav" aria-label="Main navigation">
          {navigation.map(([label, to]) => (
            <Link key={label} to={to}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="apex-header-actions">
          <span className="apex-header-location">GURUGRAM<br />INDIA</span>
          <Link className="header-cta apex-header-cta" to="/book" aria-label="Book Appointment">
            <span className="header-cta-full">Book Appointment</span><span className="header-cta-short" aria-hidden="true">Book</span><Arrow size={18} />
          </Link>
          <button
            className="menu-toggle icon-button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            aria-expanded={open}
          >
            <Menu />
          </button>
        </div>
      </header>
      {open && (
        <Modal title="Navigation" onClose={() => setOpen(false)} className="mobile-menu">
          <Logo light />
          <nav>
            {navigation.map(([label, to], i) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                key={label}
              >
                <Link to={to} onClick={() => setOpen(false)}>
                  <span>0{i + 1}</span>
                  {label}
                  <Arrow />
                </Link>
              </motion.div>
            ))}
          </nav>
          <Link to="/book" className="button button-ivory" onClick={() => setOpen(false)}>
            Begin your recovery <Arrow />
          </Link>
          <p>SECTOR 93 · GURUGRAM</p>
        </Modal>
      )}
    </>
  );
}
export function SiteFooter() {
  const { clinic } = useContent();
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Link to="/">
            <Logo light />
          </Link>
          <p>
            A more considered kind of care.
            <br />A life with more movement.
          </p>
          <div className="social-links">
            <a
              href="https://www.instagram.com/ms_physio_hub"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <Instagram size={18} />
            </a>
            <a
              href={`https://wa.me/${clinic.phone.replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <MessageCircle size={18} />
            </a>
            <a href={`tel:${clinic.phone.replace(/\s/g, '')}`} aria-label="Call clinic">
              <Phone size={17} />
            </a>
          </div>
        </div>
        <div>
          <span className="eyebrow">EXPLORE</span>
          {navigation.slice(1).map(([label, to]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </div>
        <div>
          <span className="eyebrow">FIND YOUR MOVEMENT</span>
          <Link to="/book">
            Request an appointment <Arrow size={15} />
          </Link>
          <a href={`tel:${clinic.phone.replace(/\s/g, '')}`}>{clinic.phone}</a>
          <a href="mailto:msphysiohub220@gmail.com">msphysiohub220@gmail.com</a>
          <p className="footer-address">{clinic.address}</p>
        </div>
        <div className="footer-note">
          <span className="eyebrow">A NOTE ON OUR IMAGERY</span>
          <p>
            Editorial photographs are representative stock imagery. People shown are not MS Physio
            Hub clinicians or patients. Clinic and team photographs appear only when verified.
          </p>
          <Link to="/#gallery">
            Explore the visual story <Arrow size={15} />
          </Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {clinic.name}. All rights reserved.
        </span>
        <span>
          <Link to="/privacy">Privacy & care</Link>
          <Link to="/admin">Clinic admin</Link>
        </span>
        <span>
          DESIGNED AROUND YOU <span className="small-star">✳</span>
        </span>
      </div>
    </footer>
  );
}
export function Concierge() {
  const { clinic, conciergeAI } = useContent();
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    {
      role: 'assistant',
      text: `Welcome to ${clinic.name}. A little guidance for your next step. How can I help?`,
    },
  ]);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, busy]);
  async function send(text: string) {
    if (!text.trim() || busy) return;
    setMessage('');
    setError('');
    setMessages((m) => [...m, { role: 'user', text }]);
    setBusy(true);
    try {
      const result = await api('/api/concierge', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages((m) => [...m, { role: 'assistant', text: result.reply }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={`concierge-launcher ${open ? 'active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close concierge' : 'Open MS Physio Concierge'}
        aria-expanded={open}
      >
        {open ? (
          <X size={20} />
        ) : (
          <>
            <span className="concierge-emblem">
              <Plus size={18} />
            </span>
            <span>Let’s find your next step</span>
            <MessageCircle size={18} />
          </>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="concierge-panel"
            aria-label="MS Physio Concierge"
          >
            <div className="concierge-heading">
              <span className="concierge-emblem">
                <Plus />
              </span>
              <div>
                <h3>MS Physio Concierge</h3>
                <span>{conciergeAI ? 'AI clinic assistant' : 'Your clinic guide'}</span>
              </div>
              <button
                className="icon-button"
                onClick={() => setOpen(false)}
                aria-label="Close concierge"
              >
                <X size={18} />
              </button>
            </div>
            <div className="chat-messages" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={`chat-message ${m.role}`}>
                  {m.text}
                </div>
              ))}
              {busy && <p className="chat-thinking">Finding your next step…</p>}
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <div ref={bottom} />
            </div>
            {messages.length < 3 && (
              <div className="chat-prompts">
                {['Explore services', 'My first visit', 'Find the clinic'].map((t) => (
                  <button key={t} onClick={() => send(t)}>
                    {t}
                    <Arrow size={13} />
                  </button>
                ))}
              </div>
            )}
            <Link to="/book" className="chat-book" onClick={() => setOpen(false)}>
              Request an appointment <ArrowRight size={16} />
            </Link>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(message);
              }}
              className="chat-input"
            >
              <input
                aria-label="Message to concierge"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                maxLength={1000}
              />
              <button disabled={busy || !message.trim()} aria-label="Send message">
                <Send size={18} />
              </button>
            </form>
            <p className="chat-disclaimer">
              Clinic guidance only. Please don’t share medical details.
            </p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

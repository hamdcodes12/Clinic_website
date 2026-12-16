import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { api, ContentContext, type PublicContent } from './lib';
import { SiteHeader, SiteFooter, Concierge } from './shell';
import Home from './pages/Home';
import './styles.css';
import './apex.css';
import './mobile-typography.css';
const Booking = lazy(() => import('./pages/Booking'));
const Admin = lazy(() => import('./pages/Admin'));
const Detail = lazy(() => import('./pages/Detail'));
const About = lazy(() => import('./pages/About'));
let lastTrackedPath = '';
let lastTrackedAt = 0;
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timer = setTimeout(
        () =>
          document
            .getElementById(hash.slice(1))
            ?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
            }),
        100,
      );
      return () => clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
function App() {
  const [content, setContent] = useState<PublicContent | null>(null),
    [error, setError] = useState('');
  const location = useLocation();
  useEffect(() => {
    api<PublicContent>('/api/content')
      .then(setContent)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!content || location.pathname.startsWith('/admin')) return;
    const now = Date.now();
    if (lastTrackedPath === location.pathname && now - lastTrackedAt < 1000) return;
    lastTrackedPath = location.pathname;
    lastTrackedAt = now;
    let visitorId: string;
    try {
      visitorId = sessionStorage.getItem('ms_visitor_id') || crypto.randomUUID();
      sessionStorage.setItem('ms_visitor_id', visitorId);
    } catch {
      visitorId = crypto.randomUUID();
    }
    fetch('/api/analytics/pageview', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, path: location.pathname, referrer: document.referrer }),
      keepalive: true,
    }).catch(() => {});
  }, [content, location.pathname]);
  useEffect(() => {
    if (!content) return;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', content.seo.description);
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'MedicalClinic',
      name: content.clinic.name,
      telephone: content.clinic.phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: content.clinic.address,
        addressLocality: 'Gurugram',
        addressRegion: 'Haryana',
        postalCode: '122505',
        addressCountry: 'IN',
      },
      ...(content.seo.siteUrl ? { url: content.seo.siteUrl } : {}),
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [content]);
  if (!content)
    return (
      <div className="initial-loader">
        <span className="loading-monogram">MS</span>
        <p>{error || 'A more considered kind of care.'}</p>
        {error && (
          <button className="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        )}
      </div>
    );
  const admin = location.pathname.startsWith('/admin');
  return (
    <ContentContext.Provider value={content}>
      <ScrollManager />
      {!admin && <SiteHeader />}
      <Suspense fallback={<div className="page-loader">A moment of stillness…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/book" element={<Booking />} />
          <Route path="/admin/*" element={<Admin onContentChange={setContent} />} />
          <Route path="/treatments/:id" element={<Detail kind="treatment" />} />
          <Route path="/specialists/:id" element={<Detail kind="specialist" />} />
          <Route path="/journal/:id" element={<Detail kind="journal" />} />
          <Route path="/privacy" element={<Detail kind="privacy" />} />
          <Route
            path="*"
            element={
              <main className="not-found">
                <span className="eyebrow">404 · A DIFFERENT PATH</span>
                <h1>Let’s find your way.</h1>
                <Link className="button" to="/">
                  Return home
                </Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
      {!admin && (
        <>
          <SiteFooter />
          <Concierge />
        </>
      )}
    </ContentContext.Provider>
  );
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </BrowserRouter>
  </React.StrictMode>,
);

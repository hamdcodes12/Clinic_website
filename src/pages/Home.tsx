import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  MapPin,
  Phone,
  Clock,
  Heart,
  ScanLine,
  Sprout,
  Expand,
  Check,
  ChevronRight,
  Star,
} from 'lucide-react';
import {
  useContent,
  Reveal,
  SectionLabel,
  Arrow,
  Picture,
  Modal,
  api,
  useDocumentTitle,
} from '../lib';
import BodyExplorer from './BodyExplorer';

export default function Home() {
  const c = useContent();
  useDocumentTitle(c.seo.title);
  return (
    <main id="main">
      <Hero />
      <Reveal className="belief-strip" delay={0.08}>
        <span>PERSONALIZED CARE</span>
        <i />
        <span>PURPOSEFUL MOVEMENT</span>
        <i />
        <span>THOUGHTFUL REHABILITATION</span>
        <i />
        <span>YOUR JOURNEY, AT YOUR PACE</span>
      </Reveal>
      <Philosophy />
      <Treatments />
      <BodyExplorer />
      <Journey />
      <Specialists />
      <Gallery />
      <Stories />
      <Journal />
      <FAQ />
      <Contact />
    </main>
  );
}
function Hero() {
  const { home } = useContent();
  const reduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const mediaY = useTransform(scrollYProgress, [0, 1], [0, 68]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const headlineWords = home.headline.trim().split(/\s+/);
  const accentedWord = headlineWords.pop() || 'Motion.';
  return (
    <section ref={heroRef} className="hero hero--apex" aria-labelledby="hero-title">
      <div className="apex-grid" aria-hidden="true" />
      <div className="apex-orbit" aria-hidden="true"><i /><i /></div>
      <motion.div
        className="apex-media"
        style={{ y: reduceMotion ? 0 : mediaY }}
        initial={reduceMotion ? false : { opacity: 0.72, scale: 1.035 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Picture
          src={home.heroImage}
          alt="Therapist supporting a patient with a prosthetic leg during a supervised balance exercise"
          sizes="(max-width: 700px) 85vw, 55vw"
          eager
        />
        <div className="apex-media-shade" />
        <div className="apex-media-label"><span>01 / HUMAN MOVEMENT</span><span>REPRESENTATIVE PHOTOGRAPHY</span></div>
        <div className="apex-glass" aria-hidden="true"><span className="apex-glass-pulse" /> CARE IN MOTION <span>MS / 01</span></div>
      </motion.div>
      <motion.div className="apex-content" style={{ y: reduceMotion ? 0 : contentY }}>
        <motion.div
          className="apex-eyebrow"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15 }}
        >
          <span className="apex-eyebrow-mark" aria-hidden="true" />
          <span>{home.eyebrow}</span>
        </motion.div>
        <h1 id="hero-title" className="apex-headline">
          <motion.span
            className="apex-headline-line"
            initial={reduceMotion ? false : { opacity: 0, y: 22, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 0.9, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >{headlineWords.join(' ')}{headlineWords.length > 0 && ' '}<span className="apex-headline-accent">{accentedWord}</span></motion.span>
          <motion.span
            className="apex-headline-line"
            initial={reduceMotion ? false : { opacity: 0, y: 22, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 0.9, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >{home.headlineAccent}</motion.span>
        </h1>
        <div className="apex-deck">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.69, ease: [0.16, 1, 0.3, 1] }}
          >{home.description}</motion.p>
          <div className="apex-actions">
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.82, ease: [0.16, 1, 0.3, 1] }}>
              <Link to="/book" className="apex-primary">
                <span>Begin Your Recovery</span><Arrow size={22} />
              </Link>
            </motion.div>
            <motion.div initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.94, ease: [0.16, 1, 0.3, 1] }}>
              <Link to="/#philosophy" className="apex-secondary">
                Discover Our Approach <Arrow size={17} />
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.div>
      <motion.div className="apex-bottom" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1.05 }}>
        <span><MapPin size={13} /> SECTOR 93 · GURUGRAM</span>
        <span>PERSONALIZED PHYSIOTHERAPY / PURPOSEFUL REHABILITATION</span>
        <a href="#philosophy" aria-label="Scroll to our philosophy">EXPLORE <ArrowDown size={15} /></a>
      </motion.div>
    </section>
  );
}
function Philosophy() {
  const { home } = useContent();
  return (
    <section id="philosophy" className="section philosophy">
      <Reveal variant="mask">
        <SectionLabel number="01">OUR PHILOSOPHY</SectionLabel>
        <div className="philosophy-heading">
          <h2>
            {home.philosophyTitle.split('\n').map((line, i) =>
              i === 0 ? (
                <span key={i}>
                  {line}
                  <br />
                </span>
              ) : (
                <em key={i}>{line}</em>
              ),
            )}
          </h2>
          <span className="editorial-mark">
            Care,
            <br />
            <em>considered.</em>
          </span>
        </div>
      </Reveal>
      <div className="philosophy-grid">
        <Reveal className="philosophy-image" variant="image" delay={0.08}>
          <Picture
            src={home.philosophyImage}
            alt="Physiotherapist assisting a patient with guided movement on a treatment table"
          />
          <span className="image-note">REPRESENTATIVE PHOTOGRAPHY · NOT OUR CLINIC</span>
        </Reveal>
        <Reveal className="philosophy-copy" delay={0.2}>
          <span className="mini-label">MORE THAN A TREATMENT PLAN.</span>
          {home.philosophyText.split('\n\n').map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <Link to="/book" className="text-link">
            Let’s begin with your story <Arrow />
          </Link>
          <div className="values-inline">
            <div>
              <ScanLine strokeWidth={1.2} />
              <span>
                Thoughtful
                <br />
                assessment
              </span>
            </div>
            <div>
              <Heart strokeWidth={1.2} />
              <span>
                Human-first
                <br />
                care
              </span>
            </div>
            <div>
              <Sprout strokeWidth={1.2} />
              <span>
                Progress with
                <br />
                purpose
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
function Treatments() {
  const { treatments } = useContent();
  return (
    <section id="treatments" className="section treatments-section">
      <Reveal className="section-heading" variant="mask">
        <div>
          <SectionLabel number="02">PATHWAYS TO BETTER MOVEMENT</SectionLabel>
          <h2>
            Expert care.
            <br />
            <em>Uniquely yours.</em>
          </h2>
        </div>
        <p>
          Different needs. One considered approach.
          <br />
          Explore care designed around the way
          <br className="desktop-only" /> you want to live.
        </p>
      </Reveal>
      <div className="treatment-grid">
        {treatments.map((t, i) => (
          <Reveal key={t.id} className={`treatment-card treatment-${i}`} variant="image" delay={(i % 2) * 0.12}>
            <Link to={`/treatments/${t.id}`}>
              <Picture src={t.image} alt={t.id === 'sports-rehabilitation' ? 'Physiotherapist guiding a seated leg stretch' : t.id === 'orthopedic-physiotherapy' ? 'Close view of hands providing knee physiotherapy' : t.id === 'neurological-rehabilitation' ? 'Woman practising a seated rehabilitation exercise' : 'Older adult exercising with a trainer beside him'} />
              <div className="treatment-shade" />
              <div className="treatment-top">
                <span>0{i + 1}</span>
                <span className="round-arrow">
                  <Arrow size={23} />
                </span>
              </div>
              <div className="treatment-info">
                <span className="eyebrow">{t.subtitle}</span>
                <h3>{t.title}</h3>
                <p>{t.description}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      <p className="quiet-note">
        A personal assessment helps determine which pathway is right for you.{' '}
        <Link to="/book">
          Let’s talk <Arrow size={13} />
        </Link>
      </p>
    </section>
  );
}
function Journey() {
  const { home } = useContent();
  const steps = [
    [
      'Understand',
      'We listen to your story, your routines, and the things you want to get back to.',
    ],
    ['Assess', 'A thoughtful assessment helps us understand your movement and your needs.'],
    ['Personalize', 'Together, we shape a care plan around your goals, your pace, and your life.'],
    ['Restore', 'We support your next steps and review your plan as your needs evolve.'],
  ];
  return (
    <section className="journey-section section">
      <div className="journey-contour" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <Reveal variant="mask">
        <SectionLabel number="04">YOUR RECOVERY JOURNEY</SectionLabel>
        <h2>
          {home.journeyTitle.split('\n').map((l, i) =>
            i ? (
              <em key={i}>{l}</em>
            ) : (
              <span key={i}>
                {l}
                <br />
              </span>
            ),
          )}
        </h2>
      </Reveal>
      <div className="journey-steps">
        {steps.map(([name, text], i) => (
          <Reveal key={name} delay={i * 0.1}>
            <div className="journey-step-top">
              <span>0{i + 1}</span>
              <Plus size={16} />
            </div>
            <h3>{name}</h3>
            <p>{text}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="journey-photograph" variant="image">
        <Picture src="/images/stock/recovery-journey.webp" alt="Physiotherapist guiding a patient through a floor mobility exercise" />
        <span>REAL MOVEMENT. PERSONAL PROGRESS. · REPRESENTATIVE PHOTOGRAPHY</span>
      </Reveal>
      <Reveal className="journey-bottom">
        <span>PROGRESS IS PERSONAL. SO IS EVERY STEP.</span>
        <Link to="/book" className="text-link">
          Take your first step <Arrow />
        </Link>
      </Reveal>
    </section>
  );
}
function Specialists() {
  const { specialists, clinic } = useContent();
  return (
    <section className="section specialists-section" id="specialists">
      <Reveal className="section-heading" variant="mask">
        <div>
          <SectionLabel number="05">THE HUMAN SIDE OF HEALING</SectionLabel>
          <h2>
            Expertise meets
            <br />
            <em>understanding.</em>
          </h2>
        </div>
        <p>
          Good care begins with a connection.
          <br />
          Meet the people who will help you
          <br />
          find your way forward.
        </p>
      </Reveal>
      {specialists.length ? (
        <div className="specialist-grid">
          {specialists.map((s) => (
            <Link to={`/specialists/${s.id}`} className="specialist-card" key={s.id}>
              {s.image ? (
                <Picture src={s.image} alt={s.name} />
              ) : (
                <div className="profile-no-photo">
                  {s.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </div>
              )}
              <span className="eyebrow">{s.role}</span>
              <h3>
                {s.name}
                <Arrow />
              </h3>
              <p>{s.qualifications}</p>
            </Link>
          ))}
        </div>
      ) : (
        <Reveal className="specialist-placeholder">
          <div className="specialist-symbol">
            <svg viewBox="0 0 160 160" fill="none" aria-hidden="true">
              <circle cx="80" cy="80" r="68" />
              <circle cx="80" cy="80" r="52" />
              <path d="M80 41v78M41 80h78M52 52l56 56M52 108l56-56" />
              <circle cx="80" cy="80" r="14" />
            </svg>
          </div>
          <div>
            <span className="eyebrow">PERSONAL CARE STARTS WITH A CONVERSATION</span>
            <h3>
              Let’s find the right
              <br />
              <em>specialist for you.</em>
            </h3>
            <p>
              Our verified team profiles are being prepared. Speak with the clinic to learn about
              our physiotherapists, their qualifications, and availability.
            </p>
            <a className="text-link" href={`tel:${clinic.phone.replace(/\s/g, '')}`}>
              Meet your care team by phone <Arrow />
            </a>
          </div>
          <span className="vertical-caption">MS PHYSIO HUB · GURUGRAM</span>
        </Reveal>
      )}
    </section>
  );
}
function Gallery() {
  const { gallery } = useContent();
  const [active, setActive] = useState<number | null>(null);
  return (
    <section className="gallery-section section" id="gallery">
      <Reveal className="section-heading" variant="mask">
        <div>
          <SectionLabel number="06">A VISUAL STORY OF CARE</SectionLabel>
          <h2>
            A little calm.
            <br />
            <em>A world of possibility.</em>
          </h2>
        </div>
        <p>
          A space for the real story of our clinic.
          <br />
          <span className="image-disclosure">
            Actual clinic photographs will appear here when verified.
          </span>
        </p>
      </Reveal>
      {gallery.length ? <div className="gallery-grid">
        {gallery.map((g, i) => (
          <Reveal key={g.id} className={`gallery-item gallery-item-${i % 3}`}>
            <button onClick={() => setActive(i)} aria-label={`Open image: ${g.title}`}>
              <Picture src={g.image} alt={g.caption} />
              <span className="gallery-expand">
                <Expand size={18} />
              </span>
              <span className="gallery-caption">
                <small>
                  0{i + 1} / CLINIC PHOTOGRAPHY
                </small>
                <strong>{g.title}</strong>
              </span>
            </button>
          </Reveal>
        ))}
      </div> : <Reveal className="gallery-empty"><span>01 / THE CLINIC</span><strong>Our space, as it truly is.</strong><p>Verified photographs of MS Physio Hub will be shared here soon.</p></Reveal>}
      {active !== null && (
        <Modal
          title={gallery[active].title}
          onClose={() => setActive(null)}
          className="gallery-modal"
        >
          <Picture src={gallery[active].image} alt={gallery[active].caption} eager />
          <div className="lightbox-caption">
            <div>
              <h3>{gallery[active].title}</h3>
              <p>
                {gallery[active].caption}
              </p>
            </div>
            <div>
              <button
                className="icon-button"
                onClick={() => setActive((active - 1 + gallery.length) % gallery.length)}
                aria-label="Previous image"
              >
                <ArrowLeft />
              </button>
              <span>
                {active + 1} / {gallery.length}
              </span>
              <button
                className="icon-button"
                onClick={() => setActive((active + 1) % gallery.length)}
                aria-label="Next image"
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
function Stories() {
  const { reviews, clinic } = useContent();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [pageVisible, setPageVisible] = useState(!document.hidden);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  // Preview copy is never stored in content or returned by the production API.
  const isDemo = import.meta.env.DEV && reviews.length === 0;
  const displayReviews = isDemo ? demoReviews : reviews;
  const currentIndex = displayReviews.length ? index % displayReviews.length : 0;
  const active = displayReviews[currentIndex];
  const initials = active?.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  useEffect(() => {
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);
  useEffect(() => {
    if (displayReviews.length < 2 || reduceMotion || !pageVisible || paused) return;
    const timer = window.setTimeout(() => {
      setDirection(1);
      setIndex((current) => (current + 1) % displayReviews.length);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [currentIndex, displayReviews.length, pageVisible, paused, reduceMotion]);
  function moveReview(step: number) {
    setDirection(step);
    setIndex((current) => (current + step + displayReviews.length) % displayReviews.length);
  }
  return (
    <section className="stories-section section" id="patient-stories" aria-labelledby="stories-title">
      <div className="stories-shell">
        <Reveal className="stories-intro" variant="mask">
          <SectionLabel number="07">PATIENT TESTIMONIALS</SectionLabel>
          <h2 id="stories-title">Every journey<br /><em>has a voice.</em></h2>
          <p>{isDemo ? 'A preview of how genuine patient feedback will be presented once approved.' : 'A space for words shared with permission, from the people who place their trust in care.'}</p>
        </Reveal>
        <div className="stories-grid">
          <Reveal className="review-panel" delay={0.08}>
            {active ? (
              <>
                <div className="review-panel-top">
                  <span className="review-overline">{isDemo ? 'DEMO · NOT A PATIENT REVIEW' : 'PATIENT EXPERIENCE'}</span>
                  <span className="review-quote-symbol" aria-hidden="true">“</span>
                </div>
                <div className="review-stage" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={active.id}
                    className="review-slide"
                    custom={direction}
                    variants={{
                      enter: (step: number) => ({ opacity: 0.75, x: `${-step * 100}%` }),
                      center: { opacity: 1, x: 0 },
                      exit: (step: number) => ({ opacity: 0.75, x: `${step * 100}%` }),
                    }}
                    initial={reduceMotion ? false : 'enter'}
                    animate="center"
                    exit={reduceMotion ? undefined : 'exit'}
                    transition={{ duration: reduceMotion ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {active.rating && <div className="review-stars" aria-label={`${active.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, star) => <Star key={star} size={15} fill={star < active.rating! ? 'currentColor' : 'none'} strokeWidth={1.4} />)}
                    </div>}
                    <blockquote>“{active.quote}”</blockquote>
                    <div className="review-person">
                      <span className="review-initials" aria-hidden="true">{initials}</span>
                      <span><strong>{active.name}</strong><small>{isDemo ? 'Illustrative preview only' : 'Shared with permission'}</small></span>
                      {!isDemo && active.source && <a href={active.source} target="_blank" rel="noreferrer">View source <Arrow size={14} /></a>}
                    </div>
                  </motion.div>
                </AnimatePresence>
                </div>
                {displayReviews.length > 1 && <div className="review-footer">
                  <span className="review-count">{String(currentIndex + 1).padStart(2, '0')} <i /> {String(displayReviews.length).padStart(2, '0')}</span>
                  <span className="review-progress" aria-hidden="true"><i key={`${index}-${paused}`} style={{ animationPlayState: pageVisible && !paused ? 'running' : 'paused' }} /></span>
                  <div className="review-controls">
                    <button type="button" onClick={() => moveReview(-1)} aria-label="Previous testimonial"><ArrowLeft size={18} /></button>
                    <button type="button" onClick={() => moveReview(1)} aria-label="Next testimonial"><ArrowRight size={18} /></button>
                  </div>
                </div>}
              </>
            ) : (
              <div className="review-empty">
                <span className="review-quote-symbol" aria-hidden="true">“</span>
                <h3>Real stories, thoughtfully shared.</h3>
                <p>Verified patient experiences will appear here once shared with permission.</p>
                <Link to="/book" className="text-link">Begin your journey <Arrow /></Link>
              </div>
            )}
          </Reveal>
          <Reveal className="reviews-google" delay={0.16}>
            <span className="reviews-google-index">MS / 07</span>
            <div className="reviews-google-body">
              <div className="reviews-google-monogram" aria-hidden="true">G</div>
              <span className="review-overline">EXPLORE THE CONVERSATION</span>
              <h3>Google<br /><em>Reviews.</em></h3>
              <p>Visit Google Maps to find the clinic and browse any feedback posted there.</p>
            </div>
            <a href={clinic.mapsUrl} target="_blank" rel="noreferrer" className="reviews-google-link">Read More Reviews <Arrow size={20} /></a>
          </Reveal>
        </div>
        {isDemo && <p className="reviews-demo-note">Preview only. These names, ratings, and quotes are sample content and will not appear on the production website.</p>}
      </div>
    </section>
  );
}
// Development-only design samples. Never store or publish these as patient feedback.
const demoReviews = ([
  ['Ananya S.', 5, 'I appreciated how carefully the session was explained. The atmosphere felt calm, personal, and considered.'],
  ['Rohan M.', 5, 'The team took time to listen to my questions and made each step easy to understand.'],
  ['Meera K.', 4, 'From the first conversation, I felt heard. The experience was thoughtful and easy to follow.'],
  ['Aarav P.', 5, 'The appointment process felt simple, and I knew what to expect before I arrived.'],
  ['Priya N.', 5, 'I liked that the conversation started with my goals and the activities I wanted to return to.'],
  ['Kabir A.', 4, 'Each part of the plan was explained clearly, with time for my questions.'],
  ['Sneha R.', 5, 'The team made a complex topic feel approachable without rushing the conversation.'],
  ['Ishita B.', 5, 'I felt comfortable sharing what was difficult in my daily routine.'],
  ['Dev M.', 4, 'The approach felt practical, thoughtful, and shaped around the things that matter to me.'],
  ['Kavya J.', 5, 'It was reassuring to have the next steps explained in simple, clear language.'],
  ['Nikhil T.', 5, 'I appreciated the attention to my questions and the calm pace of the visit.'],
  ['Aditi G.', 4, 'The conversation felt personal, and I never felt hurried through my concerns.'],
  ['Arjun V.', 5, 'I understood why each movement was discussed and how it related to my goals.'],
  ['Neha C.', 5, 'The space felt welcoming, and the explanation of the process was easy to follow.'],
  ['Vikram S.', 4, 'It helped to talk through my routine before thinking about a way forward.'],
  ['Pooja D.', 5, 'I appreciated being invited to ask questions at every stage.'],
  ['Rahul K.', 5, 'The visit felt organized while still leaving room for a proper conversation.'],
  ['Simran P.', 4, 'My concerns were listened to carefully, and the discussion felt collaborative.'],
  ['Sanya N.', 5, 'The care plan was described in a way I could understand and discuss.'],
  ['Karan B.', 5, 'I liked the focus on everyday movement and what I wanted to do with confidence.'],
  ['Isha M.', 4, 'There was time to explain what felt uncomfortable and what mattered most to me.'],
  ['Aditya R.', 5, 'The conversation was clear, calm, and centred on my own priorities.'],
  ['Tanvi S.', 5, 'I felt included in the discussion about possible next steps.'],
  ['Riya L.', 4, 'It was helpful to begin with an honest conversation about my routine.'],
  ['Sameer H.', 5, 'The team explained the process carefully and made space for my questions.'],
  ['Naina P.', 5, 'I liked the considered pace and the attention given to my individual goals.'],
  ['Varun C.', 4, 'The experience felt straightforward, respectful, and focused on understanding my needs.'],
] as const).map(([name, rating, quote], index) => ({ id: `demo-${index + 1}`, name, rating, source: '', quote }));
function Journal() {
  const { articles } = useContent();
  return (
    <section className="section journal-section" id="journal">
      <Reveal className="section-heading" variant="mask">
        <div>
          <SectionLabel number="08">THE MOVEMENT JOURNAL</SectionLabel>
          <h2>
            A little insight.
            <br />
            <em>A thoughtful next step.</em>
          </h2>
        </div>
        <span className="journal-side-note">
          PERSPECTIVES ON CARE
          <br />
          AND EVERYDAY MOVEMENT
        </span>
      </Reveal>
      <div className="journal-grid">
        {articles.map((a, i) => (
          <Reveal key={a.id} delay={i * 0.1}>
            <Link to={`/journal/${a.id}`} className="journal-card">
              <div className="journal-image">
                <Picture src={a.image} alt={a.id === 'your-first-visit' ? 'Physiotherapist assessing a patient’s upper-back movement' : 'Close view of a guided hand mobility exercise'} />
                <span>
                  <Arrow size={24} />
                </span>
              </div>
              <div className="journal-meta">
                <span>{a.category}</span>
                <span>3 MIN READ</span>
              </div>
              <h3>{a.title}</h3>
              <p>{a.excerpt}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
function FAQ() {
  const { faqs } = useContent();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="section faq-section">
      <Reveal variant="mask">
        <SectionLabel number="09">A LITTLE CLARITY</SectionLabel>
        <h2>
          Good questions.
          <br />
          <em>Thoughtful answers.</em>
        </h2>
        <p>Still have something on your mind?</p>
        <Link to="/#contact" className="text-link">
          We’re here to help <Arrow />
        </Link>
      </Reveal>
      <div className="faq-list">
        {faqs.map((f, i) => (
          <div key={i} className={`faq-item ${open === i ? 'open' : ''}`}>
            <button
              aria-expanded={open === i}
              aria-controls={`faq-${i}`}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <span className="faq-number">0{i + 1}</span>
              <span>{f.question}</span>
              {open === i ? <Minus size={18} /> : <Plus size={18} />}
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div
                  id={`faq-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <p>{f.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}
function Contact() {
  const { clinic } = useContent();
  const [inquiry, setInquiry] = useState(false),
    [map, setMap] = useState(false);
  return (
    <section className="contact-section section" id="contact">
      <Reveal className="contact-heading" variant="mask">
        <SectionLabel number="10">YOUR NEXT CHAPTER STARTS HERE</SectionLabel>
        <h2>
          Let’s get you
          <br />
          <em>moving again.</em>
        </h2>
        <Link to="/book" className="button button-ivory">
          Begin Your Recovery <Arrow />
        </Link>
      </Reveal>
      <div className="contact-details">
        <Reveal>
          <div className="contact-row">
            <MapPin strokeWidth={1.2} />
            <div>
              <span className="eyebrow">COME FIND US</span>
              <p>{clinic.address}</p>
              <a href={clinic.mapsUrl} target="_blank" rel="noreferrer" className="text-link">
                Get directions <Arrow size={15} />
              </a>
            </div>
          </div>
          <div className="contact-row">
            <Phone strokeWidth={1.2} />
            <div>
              <span className="eyebrow">LET’S TALK</span>
              <a className="contact-phone" href={`tel:${clinic.phone.replace(/\s/g, '')}`}>
                {clinic.phone}
              </a>
              <a
                href={`https://wa.me/${clinic.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                Connect on WhatsApp <Arrow size={15} />
              </a>
            </div>
          </div>
          <div className="contact-row">
            <Clock strokeWidth={1.2} />
            <div>
              <span className="eyebrow">PLAN YOUR VISIT</span>
              <p>{clinic.hours}</p>
              <button className="text-link" onClick={() => setInquiry(true)}>
                Send an inquiry <Arrow size={15} />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
      <div className="contact-map">
        {map ? (
          <iframe
            title="MS Physio Hub location on Google Maps"
            src={`https://www.google.com/maps?q=${encodeURIComponent(clinic.address)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <button onClick={() => setMap(true)}>
            <div className="map-lines" />
            <span className="map-pin">
              <MapPin size={27} />
            </span>
            <strong>Find us in Gurugram</strong>
            <span>SECTOR 93 · HAYATPUR</span>
            <small>
              Load Google Maps <Arrow size={13} />
            </small>
          </button>
        )}
      </div>
      {inquiry && (
        <Modal title="Send an inquiry" onClose={() => setInquiry(false)}>
          <InquiryForm />
        </Modal>
      )}
    </section>
  );
}
function InquiryForm() {
  const [done, setDone] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: data.get('name'),
          phone: data.get('phone'),
          message: data.get('message'),
          consent: data.get('consent') === 'on',
          website: data.get('website'),
        }),
      });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="inquiry-form">
      <span className="eyebrow">A CONVERSATION IS A GOOD START</span>
      <h2>{done ? 'We’ve received your note.' : 'How can we help?'}</h2>
      {done ? (
        <p>
          The clinic can review your inquiry and contact you using the number you provided. For
          time-sensitive questions, please call directly.
        </p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Your name
            <input name="name" required minLength={2} maxLength={100} autoComplete="name" />
          </label>
          <label>
            Phone number
            <input
              name="phone"
              type="tel"
              required
              pattern="[+0-9 ()\-]{10,20}"
              autoComplete="tel"
            />
          </label>
          <label>
            Your question
            <textarea
              name="message"
              required
              minLength={5}
              maxLength={1000}
              placeholder="Please avoid sharing medical records or sensitive health details."
            />
          </label>
          <input
            name="website"
            className="honeypot"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <label className="checkbox-label">
            <input type="checkbox" name="consent" required />
            <span>
              I agree to be contacted about this inquiry and have read the{' '}
              <Link to="/privacy">privacy notice</Link>.
            </span>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button" disabled={busy}>
            {busy ? 'Sending…' : 'Send inquiry'}
            <Arrow />
          </button>
        </form>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  ShieldCheck,
  Phone,
  Download,
  Eye,
  Printer,
} from 'lucide-react';
import {
  useContent,
  api,
  Arrow,
  SectionLabel,
  formatDate,
  formatTime,
  useDocumentTitle,
  Picture,
} from '../lib';
import { istNow } from '../../shared/time';
import { appointmentDocument } from '../pdf';
type Slot = { id: string; date: string; time: string; specialist: string };
const steps = ['Your care', 'Your specialist', 'Your day', 'Your time', 'About you', 'Review'];
export default function Booking() {
  const c = useContent();
  useDocumentTitle('Request an Appointment — MS Physio Hub');
  const [params] = useSearchParams();
  const [step, setStep] = useState(0),
    [treatment, setTreatment] = useState(params.get('treatment') || ''),
    [specialist, setSpecialist] = useState(''),
    [date, setDate] = useState(''),
    [time, setTime] = useState(''),
    [slotId, setSlotId] = useState(''),
    [slots, setSlots] = useState<Slot[]>([]),
    [loading, setLoading] = useState(true),
    [preference, setPreference] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [reference, setReference] = useState(''),
    [idempotencyKey] = useState(() => crypto.randomUUID());
  const [info, setInfo] = useState({
    name: '',
    phone: '',
    email: '',
    consent: false,
    notificationConsent: false,
  });
  const [month, setMonth] = useState(() => new Date(istNow().slice(0, 7) + '-01T12:00:00'));
  const today = istNow().slice(0, 10);
  useEffect(() => {
    api<Slot[]>('/api/availability')
      .then((s) => {
        setSlots(s);
        if (!s.length) setPreference(true);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  const people = c.specialists.filter(
    (s) => !s.treatments.length || s.treatments.includes(treatment),
  );
  const available = slots.filter((s) => s.specialist === specialist);
  const daySlots = available.filter((s) => s.date === date);
  function changeSpecialist(id: string) {
    setSpecialist(id);
    setDate('');
    setTime('');
    setSlotId('');
  }
  function move(next: number) {
    setError('');
    setStep(next);
    document.getElementById('booking-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function next() {
    if (step === 0 && !c.treatments.some((t) => t.id === treatment)) {
      setError('Choose the care you’d like to explore.');
      return;
    }
    if (step === 2 && !date) {
      setError('Choose a day to continue.');
      return;
    }
    if (step === 3 && !time) {
      setError('Choose a time to continue.');
      return;
    }
    move(step + 1);
  }
  async function submit() {
    setBusy(true);
    setError('');
    try {
      const result = await api('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          treatment,
          specialist,
          slotId: slotId || undefined,
          preferredDate: date,
          preferredTime: time,
          ...info,
          idempotencyKey,
        }),
      });
      setReference(result.reference);
    } catch (e) {
      setError((e as Error).message);
      const fresh = await api<Slot[]>('/api/availability').catch(() => slots);
      setSlots(fresh);
    } finally {
      setBusy(false);
    }
  }
  async function openDocument(action: 'view' | 'download' | 'print') {
    try {
      setError('');
      await appointmentDocument(`/api/appointments/${reference}/pdf`, reference, action, { idempotencyKey });
    } catch (problem) {
      setError((problem as Error).message);
    }
  }
  if (reference)
    return (
      <main id="main" className="confirmation-page">
        <div className="confirmation-icon">
          <Check size={34} strokeWidth={1.3} />
        </div>
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        <h1>
          A thoughtful
          <br />
          <em>first step.</em>
        </h1>
        <p>
          Your appointment request has been received.
          <br />
          The clinic will review it and confirm the details with you.
        </p>
        <div className="confirmation-card">
          <span className="status-badge pending">Pending clinic confirmation</span>
          <span className="eyebrow">YOUR BOOKING REFERENCE</span>
          <strong>{reference}</strong>
          <div>
            <span>{c.treatments.find((t) => t.id === treatment)?.title}</span>
            <span>
              {formatDate(date)} · {formatTime(time)} IST
            </span>
          </div>
          <p>
            Please wait for direct confirmation before visiting. Automated email or WhatsApp
            delivery depends on the clinic’s configured services.
          </p>
          <div className="confirmation-document-actions">
            <button onClick={() => openDocument('view')} className="text-link"><Eye size={16} /> View PDF</button>
            <button onClick={() => openDocument('download')} className="text-link"><Download size={16} /> Download PDF</button>
            <button onClick={() => openDocument('print')} className="text-link"><Printer size={16} /> Print PDF</button>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
        <div className="confirmation-actions">
          <a
            href={`https://wa.me/${c.clinic.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello MS Physio Hub, I would like to check appointment request ${reference}.`)}`}
            target="_blank"
            rel="noreferrer"
            className="button"
          >
            Contact the clinic <Arrow />
          </a>
          <Link to="/" className="text-link">
            Return home <Arrow />
          </Link>
        </div>
      </main>
    );
  const startDay = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  return (
    <main id="main" className="booking-page">
      <aside className="booking-intro">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to MS Physio Hub
        </Link>
        <SectionLabel>YOUR JOURNEY BEGINS HERE</SectionLabel>
        <h1>
          Make room <br />
          for <em>better.</em>
        </h1>
        <p>
          A little time for yourself. <br />A meaningful step toward the <br />
          way you want to move.
        </p>
        <div className="booking-reassurance">
          <ShieldCheck size={22} strokeWidth={1.2} />
          <div>
            <strong>Personal. Considered. Yours.</strong>
            <span>Only the details needed to arrange your visit. No medical records required.</span>
          </div>
        </div>
        <div className="booking-help">
          <span className="eyebrow">PREFER A CONVERSATION?</span>
          <a href={`tel:${c.clinic.phone.replace(/\s/g, '')}`}>
            <Phone size={16} />
            {c.clinic.phone}
          </a>
        </div>
        <Picture src="/images/stock/booking-care.webp" alt="Physiotherapist helping a patient with a guided leg mobility exercise" />
      </aside>
      <div className="booking-workspace" id="booking-top">
        <div className="booking-progress">
          <div>
            <span>YOUR APPOINTMENT REQUEST</span>
            <span>0{step + 1} / 06</span>
          </div>
          <div className="progress-track">
            {steps.map((s, i) => (
              <button
                key={s}
                title={s}
                aria-label={`Step ${i + 1}: ${s}`}
                aria-current={step === i ? 'step' : undefined}
                disabled={i >= step}
                onClick={() => move(i)}
                className={i <= step ? 'complete' : ''}
              />
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            className="booking-step"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
          >
            <span className="eyebrow">{steps[step]}</span>
            {step === 0 && (
              <>
                <h2>
                  What brings
                  <br />
                  <em>you here?</em>
                </h2>
                <p>Select the care you’d like to explore. We’ll help with the rest.</p>
                <div className="booking-options">
                  {c.treatments.map((t, i) => (
                    <button
                      key={t.id}
                      className={treatment === t.id ? 'selected' : ''}
                      aria-pressed={treatment === t.id}
                      onClick={() => {
                        setTreatment(t.id);
                        changeSpecialist('');
                      }}
                    >
                      <span className="option-number">0{i + 1}</span>
                      <div>
                        <strong>{t.title}</strong>
                        <small>{t.description}</small>
                      </div>
                      <span className="option-radio">
                        {treatment === t.id && <Check size={13} />}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <h2>
                  A connection
                  <br />
                  <em>that feels right.</em>
                </h2>
                <p>Choose a specialist, or let the clinic guide you.</p>
                <div className="booking-options">
                  <button
                    className={specialist === '' ? 'selected' : ''}
                    aria-pressed={specialist === ''}
                    onClick={() => changeSpecialist('')}
                  >
                    <div>
                      <strong>Let the clinic guide me</strong>
                      <small>A team member will help identify suitable care.</small>
                    </div>
                    <span className="option-radio">{specialist === '' && <Check size={13} />}</span>
                  </button>
                  {people.map((p) => (
                    <button
                      key={p.id}
                      className={specialist === p.id ? 'selected' : ''}
                      aria-pressed={specialist === p.id}
                      onClick={() => changeSpecialist(p.id)}
                    >
                      <div>
                        <strong>{p.name}</strong>
                        <small>{p.qualifications}</small>
                      </div>
                      <span className="option-radio">
                        {specialist === p.id && <Check size={13} />}
                      </span>
                    </button>
                  ))}
                </div>
                {!people.length && (
                  <div className="booking-notice">
                    Verified specialist profiles are being prepared. The clinic can discuss
                    qualifications and availability with you directly.
                  </div>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <h2>
                  A day
                  <br />
                  <em>for yourself.</em>
                </h2>
                <p>
                  {preference
                    ? 'Choose a preferred day. This is a request, subject to clinic availability.'
                    : 'Select a day with clinic-published appointment times.'}
                </p>
                {loading ? (
                  <p>Checking availability…</p>
                ) : (
                  <>
                    <div className="booking-mode">
                      <button
                        className={!preference ? 'active' : ''}
                        onClick={() => {
                          setPreference(false);
                          setDate('');
                          setTime('');
                          setSlotId('');
                        }}
                      >
                        Published availability
                      </button>
                      <button
                        className={preference ? 'active' : ''}
                        onClick={() => {
                          setPreference(true);
                          setDate('');
                          setTime('');
                          setSlotId('');
                        }}
                      >
                        Request a preference
                      </button>
                    </div>
                    {!preference && !available.length ? (
                      <div className="booking-notice">
                        No appointment times have been published for this selection.{' '}
                        <button className="text-link" onClick={() => setPreference(true)}>
                          Request your preferred day <Arrow size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="calendar">
                        <div className="calendar-header">
                          <button
                            className="icon-button"
                            aria-label="Previous month"
                            disabled={monthKey <= today.slice(0, 7)}
                            onClick={() =>
                              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))
                            }
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <strong>
                            {month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                          </strong>
                          <button
                            className="icon-button"
                            aria-label="Next month"
                            onClick={() =>
                              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))
                            }
                          >
                            <ChevronRight size={18} />
                          </button>
                        </div>
                        <div className="calendar-grid">
                          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                            <span key={`day-${i}`} className="calendar-weekday">
                              {d}
                            </span>
                          ))}
                          {Array.from({ length: startDay }, (_, i) => (
                            <span key={`blank-${i}`} />
                          ))}
                          {Array.from({ length: days }, (_, i) => {
                            const value = `${monthKey}-${String(i + 1).padStart(2, '0')}`;
                            const enabled =
                              value >= today &&
                              (preference || available.some((s) => s.date === value));
                            return (
                              <button
                                key={value}
                                disabled={!enabled}
                                aria-label={formatDate(value)}
                                aria-pressed={date === value}
                                className={date === value ? 'selected' : ''}
                                onClick={() => {
                                  setDate(value);
                                  setTime('');
                                  setSlotId('');
                                }}
                              >
                                {i + 1}
                                {!preference && enabled && <i />}
                              </button>
                            );
                          })}
                        </div>
                        <div className="calendar-legend">
                          <i />
                          {preference
                            ? 'Preferred date · subject to confirmation'
                            : 'Clinic-published availability'}
                          <span>All times in IST</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {step === 3 && (
              <>
                <h2>
                  A moment
                  <br />
                  <em>that suits you.</em>
                </h2>
                <p>
                  <CalendarDays size={16} /> {formatDate(date)} · India Standard Time
                </p>
                {preference ? (
                  <>
                    <div className="booking-notice">
                      You’re choosing a preference, not a confirmed slot. The clinic will contact
                      you to arrange a suitable time.
                    </div>
                    <label className="time-preference">
                      Your preferred time
                      <input
                        type="time"
                        value={time}
                        onInput={(e) => setTime(e.currentTarget.value)}
                        onChange={(e) => setTime(e.target.value)}
                        required
                      />
                    </label>
                  </>
                ) : (
                  <div className="time-grid">
                    {daySlots.map((s) => (
                      <button
                        key={s.id}
                        aria-pressed={slotId === s.id}
                        className={slotId === s.id ? 'selected' : ''}
                        onClick={() => {
                          setSlotId(s.id);
                          setTime(s.time);
                        }}
                      >
                        <Clock size={15} />
                        {formatTime(s.time)}
                      </button>
                    ))}
                  </div>
                )}
                <button className="text-link" onClick={() => move(2)}>
                  Choose a different day <Arrow size={15} />
                </button>
              </>
            )}
            {step === 4 && (
              <>
                <h2>
                  Let’s make
                  <br />
                  <em>an introduction.</em>
                </h2>
                <p>Just a few details so the clinic can get in touch.</p>
                <form
                  id="patient-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    next();
                  }}
                  className="patient-form"
                >
                  <label>
                    Your full name
                    <input
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={100}
                      value={info.name}
                      onChange={(e) => setInfo({ ...info, name: e.target.value })}
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      type="tel"
                      autoComplete="tel"
                      required
                      pattern="[+0-9 ()\-]{10,20}"
                      placeholder="+91"
                      value={info.phone}
                      onChange={(e) => setInfo({ ...info, phone: e.target.value })}
                    />
                  </label>
                  <label>
                    Email address <span>(optional)</span>
                    <input
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      value={info.email}
                      onChange={(e) => setInfo({ ...info, email: e.target.value })}
                    />
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      required
                      checked={info.consent}
                      onChange={(e) => setInfo({ ...info, consent: e.target.checked })}
                    />
                    <span>
                      I agree to the clinic using these details to manage my appointment request. I
                      have read the{' '}
                      <Link to="/privacy" target="_blank">
                        privacy notice
                      </Link>
                      .
                    </span>
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={info.notificationConsent}
                      onChange={(e) => setInfo({ ...info, notificationConsent: e.target.checked })}
                    />
                    <span>
                      Send appointment updates by email or WhatsApp when available. Optional; no
                      marketing messages.
                    </span>
                  </label>
                </form>
              </>
            )}
            {step === 5 && (
              <>
                <h2>
                  Your next step,
                  <br />
                  <em>considered.</em>
                </h2>
                <p>Take a moment to check your request.</p>
                <div className="booking-summary">
                  {[
                    ['Your care', c.treatments.find((t) => t.id === treatment)?.title, 0],
                    [
                      'Your specialist',
                      people.find((p) => p.id === specialist)?.name || 'Clinic-guided selection',
                      1,
                    ],
                    ['Your day', formatDate(date), 2],
                    [
                      'Your time',
                      `${formatTime(time)} IST${preference ? ' · preferred time' : ''}`,
                      3,
                    ],
                    ['Your details', `${info.name} · ${info.phone}`, 4],
                    ...(info.email ? [['Email', info.email, 4]] : []),
                  ].map(([label, value, target]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                      <button onClick={() => move(Number(target))} aria-label={`Edit ${label}`}>
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
                <div className="booking-notice">
                  <ShieldCheck size={20} />
                  <span>
                    This is an appointment request. The clinic will confirm availability and any
                    fees directly. Please wait for confirmation before visiting.
                  </span>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="booking-navigation">
          <button
            className="text-link"
            disabled={step === 0 || busy}
            onClick={() => move(step - 1)}
          >
            <ArrowLeft size={16} /> Back
          </button>
          {step === 5 ? (
            <button className="button" onClick={submit} disabled={busy}>
              {busy ? 'Sending your request…' : 'Submit appointment request'}
              <Arrow />
            </button>
          ) : step === 4 ? (
            <button className="button" type="submit" form="patient-form">
              Review your request <ArrowRight size={16} />
            </button>
          ) : (
            <button className="button" onClick={next} disabled={loading && step === 2}>
              Continue <ArrowRight size={16} />
            </button>
          )}
        </div>
        <p className="booking-footnote">A request for care. A conversation to follow.</p>
      </div>
    </main>
  );
}

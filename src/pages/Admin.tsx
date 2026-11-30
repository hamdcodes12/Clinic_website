import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  FileText,
  Stethoscope,
  Image,
  BookOpen,
  Quote,
  Search,
  Clock,
  Bell,
  Settings,
  LogOut,
  ArrowUpRight,
  Plus,
  Trash2,
  Save,
  Check,
  X,
  ChevronRight,
  Menu,
  RefreshCw,
  LockKeyhole,
  Mail,
  MessageSquare,
  Activity,
  Download,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import {
  api,
  Logo,
  Arrow,
  Modal,
  formatDate,
  formatTime,
  type PublicContent,
  useDocumentTitle,
} from '../lib';
import type { Content } from '../../shared/content';
import { istNow } from '../../shared/time';
import './admin.css';
type Session = { authenticated: boolean; csrf?: string; email?: string; setupAvailable?: boolean };
type Overview = {
  appointments: any[];
  inquiries: any[];
  slots: any[];
  notifications: any[];
  activity: any[];
  integrations: { email: boolean; whatsapp: boolean; concierge: boolean };
  database: string;
};
const sections = [
  ['overview', 'Overview', LayoutDashboard],
  ['appointments', 'Appointments', CalendarDays],
  ['calendar', 'Availability', Clock],
  ['inquiries', 'Patient inquiries', MessageSquare],
  ['specialists', 'Specialists', Users],
  ['treatments', 'Treatments', Stethoscope],
  ['home', 'Homepage', FileText],
  ['gallery', 'Gallery', Image],
  ['articles', 'Journal', BookOpen],
  ['reviews', 'Patient stories', Quote],
  ['faqs', 'FAQs', MessageSquare],
  ['seo', 'SEO', Search],
  ['hours', 'Clinic timings', Clock],
  ['notifications', 'Notifications & AI', Bell],
  ['clinic', 'Website settings', Settings],
] as const;
const emptyOverview: Overview = {
  appointments: [],
  inquiries: [],
  slots: [],
  notifications: [],
  activity: [],
  integrations: { email: false, whatsapp: false, concierge: false },
  database: '',
};
export default function Admin({
  onContentChange,
}: {
  onContentChange: (c: PublicContent) => void;
}) {
  useDocumentTitle('Clinic Workspace — MS Physio Hub');
  const [session, setSession] = useState<Session | null>(null),
    [active, setActive] = useState('overview'),
    [mobile, setMobile] = useState(false),
    [content, setContent] = useState<Content | null>(null),
    [version, setVersion] = useState(0),
    [overview, setOverview] = useState<Overview>(emptyOverview),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  useEffect(() => {
    api<Session>('/api/auth/session')
      .then(setSession)
      .catch((e) => setError(e.message));
  }, []);
  async function refresh() {
    setError('');
    try {
      const [c, o] = await Promise.all([
        api('/api/admin/content'),
        api<Overview>('/api/admin/overview'),
      ]);
      setContent(c.data);
      setVersion(c.version);
      setOverview(o);
      setDirty(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function refreshOverview() {
    setOverview(await api<Overview>('/api/admin/overview'));
  }
  useEffect(() => {
    if (session?.authenticated) refresh();
  }, [session?.authenticated]);
  useEffect(() => {
    if (!dirty) return;
    const listener = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', listener);
    return () => window.removeEventListener('beforeunload', listener);
  }, [dirty]);
  function update(key: string, value: any) {
    setContent((c) => ({ ...c!, [key]: value }));
    setDirty(true);
    setNotice('');
  }
  async function mutate(path: string, method: string, body?: any) {
    setError('');
    setNotice('');
    try {
      const result = await api(path, {
        method,
        headers: { 'x-csrf-token': session?.csrf || '' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      await refreshOverview();
      return result;
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  }
  async function save() {
    setBusy(true);
    setError('');
    try {
      const result = await api('/api/admin/content', {
        method: 'PUT',
        headers: { 'x-csrf-token': session?.csrf || '' },
        body: JSON.stringify({ data: content, version }),
      });
      setVersion(result.version);
      setDirty(false);
      onContentChange(await api<PublicContent>('/api/content'));
      setNotice('Your changes are now live on the website.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (dirty && !window.confirm('Leave without saving your content changes?')) return;
    try {
      await mutate('/api/auth/logout', 'POST');
    } catch {}
    setSession({ authenticated: false });
    setContent(null);
  }
  if (!session)
    return <main className="admin-loading">{error || 'Opening your clinic workspace…'}</main>;
  if (!session.authenticated) return <AdminLogin session={session} onLogin={setSession} />;
  return (
    <div className="admin-app">
      <aside className={`admin-sidebar ${mobile ? 'mobile-open' : ''}`}>
        <Link to="/">
          <Logo light />
        </Link>
        <span className="admin-workspace-label">CLINIC WORKSPACE</span>
        <nav>
          {sections.map(([id, label, Icon]) => (
            <button
              key={id}
              className={active === id ? 'active' : ''}
              onClick={() => {
                setActive(id);
                setMobile(false);
                setNotice('');
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id === 'appointments' &&
                overview.appointments.filter((a) => a.status === 'pending').length > 0 && (
                  <b>{overview.appointments.filter((a) => a.status === 'pending').length}</b>
                )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/" target="_blank">
            View website <Arrow size={16} />
          </Link>
          <button onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-header">
          <button
            className="admin-menu icon-button"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle admin navigation"
          >
            <Menu />
          </button>
          <div>
            <span>MS PHYSIO HUB</span>
            <ChevronRight size={14} />
            <strong>{sections.find((s) => s[0] === active)?.[1]}</strong>
          </div>
          <div className="admin-user">
            <span className="admin-avatar">{session.email?.[0].toUpperCase()}</span>
            <span>{session.email}</span>
          </div>
        </header>
        <main className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="eyebrow">A LITTLE ORDER. MORE ROOM FOR CARE.</span>
              <h1>
                {active === 'overview'
                  ? 'Your clinic, at a glance.'
                  : sections.find((s) => s[0] === active)?.[1]}
              </h1>
            </div>
            {!['overview', 'appointments', 'calendar', 'inquiries'].includes(active) && (
              <button className="button" disabled={!dirty || busy} onClick={save}>
                <Save size={16} />
                {busy ? 'Saving…' : dirty ? 'Publish changes' : 'All changes saved'}
              </button>
            )}
          </div>
          {error && (
            <div role="alert" className="admin-alert error">
              {error}
              <button onClick={() => setError('')} aria-label="Dismiss error">
                <X size={16} />
              </button>
            </div>
          )}
          {notice && (
            <div role="status" className="admin-alert success">
              <Check size={18} />
              {notice}
            </div>
          )}
          {dirty && (
            <div className="admin-unsaved">
              You have unpublished content changes. <button onClick={save}>Publish now</button>
            </div>
          )}
          {content && (
            <>
              {active === 'overview' && <Dashboard overview={overview} navigate={setActive} />}
              {active === 'appointments' && (
                <Appointments overview={overview} content={content} mutate={mutate} />
              )}
              {active === 'calendar' && (
                <Availability overview={overview} content={content} mutate={mutate} />
              )}
              {active === 'inquiries' && <Inquiries overview={overview} mutate={mutate} />}
              {['treatments', 'specialists', 'gallery', 'articles', 'reviews', 'faqs'].includes(
                active,
              ) && (
                <CollectionEditor
                  kind={active}
                  items={(content as any)[active]}
                  onChange={(items) => update(active, items)}
                  csrf={session.csrf || ''}
                  treatments={content.treatments}
                />
              )}
              {['home', 'clinic', 'seo'].includes(active) && (
                <ObjectEditor
                  kind={active}
                  value={(content as any)[active]}
                  onChange={(value) => update(active, value)}
                  csrf={session.csrf || ''}
                />
              )}
              {active === 'hours' && (
                <div className="admin-panel">
                  <span className="eyebrow">VISIT INFORMATION</span>
                  <h2>Set expectations before a visit.</h2>
                  <p>
                    Publish only verified clinic hours. Appointment availability is managed
                    separately under Availability.
                  </p>
                  <label>
                    Opening hours
                    <textarea
                      rows={6}
                      value={content.clinic.hours}
                      onChange={(e) =>
                        update('clinic', { ...content.clinic, hours: e.target.value })
                      }
                    />
                  </label>
                  <div className="admin-info">
                    <Clock size={19} />
                    <p>
                      To offer a bookable time, publish a dated slot in Availability. No hours or
                      slots are assumed automatically.
                    </p>
                  </div>
                </div>
              )}
              {active === 'notifications' && (
                <Notifications
                  content={content}
                  overview={overview}
                  onChange={(value) => update('notifications', value)}
                  mutate={mutate}
                />
              )}
            </>
          )}
        </main>
        <footer className="admin-footer">
          <span>
            <ShieldCheck size={13} /> Secure clinic workspace
          </span>
          <span>{overview.database}</span>
        </footer>
      </div>
    </div>
  );
}
function AdminLogin({ session, onLogin }: { session: Session; onLogin: (s: Session) => void }) {
  const [setup, setSetup] = useState(session.setupAvailable || false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = JSON.stringify({ email: form.get('email'), password: form.get('password') });
    setBusy(true);
    setError('');
    try {
      if (setup) await api('/api/auth/setup', { method: 'POST', body });
      onLogin(await api('/api/auth/login', { method: 'POST', body }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="admin-login">
      <div className="admin-login-story">
        <Link to="/">
          <Logo light />
        </Link>
        <span className="eyebrow">THE SPACE BEHIND THE CARE</span>
        <h1>
          A little order.
          <br />
          <em>
            More room
            <br />
            for care.
          </em>
        </h1>
        <p>
          Your clinic’s content, appointments,
          <br />
          and everyday essentials, together.
        </p>
        <div className="admin-login-art" aria-hidden="true" />
      </div>
      <div className="admin-login-form">
        <Link to="/" className="back-link">
          ← Back to website
        </Link>
        <div>
          <span className="login-lock">
            <LockKeyhole size={23} strokeWidth={1.2} />
          </span>
          <span className="eyebrow">MS PHYSIO HUB · CLINIC WORKSPACE</span>
          <h2>{setup ? 'Make this space yours.' : 'Welcome back.'}</h2>
          <p>
            {setup
              ? 'Create the first administrator account. This setup is available only on this computer.'
              : 'Sign in to manage your clinic experience.'}
          </p>
          <form onSubmit={submit}>
            <label>
              Email address
              <input type="email" name="email" autoComplete="username" required maxLength={254} />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={setup ? 'new-password' : 'current-password'}
                required
                minLength={setup ? 12 : 1}
                maxLength={128}
              />
              {setup && <small>Use at least 12 characters. There is no default password.</small>}
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button" disabled={busy}>
              {busy
                ? 'Opening your workspace…'
                : setup
                  ? 'Create administrator account'
                  : 'Sign in'}
              <Arrow />
            </button>
          </form>
          {session.setupAvailable && (
            <button className="text-link" onClick={() => setSetup(!setup)}>
              {setup ? 'Already have an account? Sign in' : 'Create the first administrator'}
            </button>
          )}
          <p className="admin-login-privacy">
            Authorized clinic personnel only.
            <br />
            Your session expires after eight hours.
          </p>
        </div>
      </div>
    </main>
  );
}
function Dashboard({
  overview: o,
  navigate,
}: {
  overview: Overview;
  navigate: (id: string) => void;
}) {
  const today = istNow().slice(0, 10);
  const cards = [
    ['Appointment requests', o.appointments.length, CalendarDays],
    ['Awaiting confirmation', o.appointments.filter((a) => a.status === 'pending').length, Clock],
    [
      'Today’s confirmed visits',
      o.appointments.filter((a) => a.date === today && a.status === 'confirmed').length,
      Users,
    ],
    ['New inquiries', o.inquiries.filter((i) => i.status === 'new').length, MessageSquare],
  ] as const;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + 'T12:00:00');
    d.setDate(d.getDate() - 6 + i);
    const date = d.toISOString().slice(0, 10);
    return {
      day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      count: o.appointments.filter((a) => String(a.created_at).slice(0, 10) === date).length,
    };
  });
  const max = Math.max(...week.map((w) => w.count), 1);
  return (
    <>
      <div className="admin-stat-grid">
        {cards.map(([title, value, Icon]) => (
          <div className="admin-stat" key={title}>
            <span>
              {title}
              <Icon size={18} />
            </span>
            <strong>{value.toString().padStart(2, '0')}</strong>
            <small>From your clinic records</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="admin-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">THE LAST SEVEN DAYS</span>
              <h2>Appointment requests</h2>
            </div>
            <Activity size={20} />
          </div>
          <div className="analytics-chart">
            {week.map((w) => (
              <div key={w.day}>
                <span>{w.count}</span>
                <i style={{ height: `${Math.max(2, (w.count / max) * 130)}px` }} />
                <small>{w.day}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel quick-actions">
          <span className="eyebrow">YOUR NEXT STEPS</span>
          <h2>A well-prepared clinic.</h2>
          {[
            ['calendar', 'Publish appointment times'],
            ['specialists', 'Add verified specialist profiles'],
            ['gallery', 'Add your clinic photography'],
            ['notifications', 'Configure notifications'],
          ].map(([id, label]) => (
            <button key={id} onClick={() => navigate(id)}>
              {label}
              <Arrow size={18} />
            </button>
          ))}
        </section>
        <section className="admin-panel dashboard-appointments">
          <div className="panel-heading">
            <h2>Recent requests</h2>
            <button className="text-link" onClick={() => navigate('appointments')}>
              View all <Arrow size={15} />
            </button>
          </div>
          {o.appointments.length ? (
            <div className="compact-list">
              {o.appointments.slice(0, 5).map((a) => (
                <div key={a.id}>
                  <span className="patient-avatar">{a.name[0]}</span>
                  <div>
                    <strong>{a.name}</strong>
                    <small>
                      {formatDate(a.date)} · {formatTime(a.time)}
                    </small>
                  </div>
                  <span className={`status-badge ${a.status}`}>{a.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="A calm beginning."
              text="New appointment requests will appear here as patients get in touch."
            />
          )}
        </section>
        <section className="admin-panel">
          <h2>Workspace activity</h2>
          {o.activity.length ? (
            <div className="activity-list">
              {o.activity.slice(0, 5).map((a) => (
                <div key={a.id}>
                  <i />
                  <div>
                    <p>{a.action}</p>
                    <small>
                      {new Date(a.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}{' '}
                      IST
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>No activity yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
function EmptyState({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="admin-empty">
      <Icon size={32} strokeWidth={1} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
function Appointments({
  overview: o,
  content,
  mutate,
}: {
  overview: Overview;
  content: Content;
  mutate: Function;
}) {
  const [search, setSearch] = useState(''),
    [filter, setFilter] = useState('all'),
    [selected, setSelected] = useState<string | null>(null),
    [assign, setAssign] = useState(''),
    [error, setError] = useState('');
  const rows = o.appointments.filter(
    (a) =>
      (filter === 'all' || a.status === filter) &&
      `${a.name} ${a.reference} ${a.phone}`.toLowerCase().includes(search.toLowerCase()),
  );
  const appointment = o.appointments.find((a) => a.id === selected);
  async function action(path: string, method: string, body?: any) {
    try {
      setError('');
      await mutate(path, method, body);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const free = o.slots.filter(
    (s) =>
      s.enabled &&
      `${s.date}T${s.time}` > istNow() &&
      !o.appointments.some(
        (a) => a.slot_id === s.id && ['pending', 'confirmed'].includes(a.status),
      ),
  );
  return (
    <>
      <div className="admin-toolbar">
        <label className="search-input">
          <Search size={17} />
          <input
            aria-label="Search appointments"
            placeholder="Search name, phone or reference"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All statuses' : s}
            </option>
          ))}
        </select>
        <span>{rows.length} requests</span>
      </div>
      <div className="admin-table-wrap">
        {rows.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Care pathway</th>
                <th>Requested time · IST</th>
                <th>Status</th>
                <th>Reference</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.name}</strong>
                    <small>{a.phone}</small>
                  </td>
                  <td>
                    {content.treatments.find((t) => t.id === a.treatment)?.title || a.treatment}
                  </td>
                  <td>
                    {formatDate(a.date)}
                    <small>
                      {formatTime(a.time)} · {a.slot_id ? 'Published slot' : 'Preference request'}
                    </small>
                  </td>
                  <td>
                    <span className={`status-badge ${a.status}`}>{a.status}</span>
                  </td>
                  <td className="mono">{a.reference}</td>
                  <td>
                    <button
                      className="icon-button"
                      onClick={() => {
                        setSelected(a.id);
                        setAssign('');
                        setError('');
                      }}
                      aria-label={`Manage ${a.reference}`}
                    >
                      <ArrowUpRight size={19} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="Room for your next patient."
            text="Requests matching this view will appear here. Publish availability to offer specific appointment times."
          />
        )}
      </div>
      {appointment && (
        <Modal title="Manage appointment" onClose={() => setSelected(null)}>
          <div className="admin-modal-content">
            <span className="eyebrow">{appointment.reference}</span>
            <h2>{appointment.name}</h2>
            <span className={`status-badge ${appointment.status}`}>{appointment.status}</span>
            <div className="appointment-information">
              <p>
                <strong>Phone</strong>
                <a href={`tel:+${appointment.phone}`}>+{appointment.phone}</a>
              </p>
              <p>
                <strong>Email</strong>
                <span>{appointment.email || 'Not supplied'}</span>
              </p>
              <p>
                <strong>Care pathway</strong>
                <span>{content.treatments.find((t) => t.id === appointment.treatment)?.title}</span>
              </p>
              <p>
                <strong>Requested</strong>
                <span>
                  {formatDate(appointment.date)} · {formatTime(appointment.time)} IST
                </span>
              </p>
              <p>
                <strong>Specialist</strong>
                <span>
                  {content.specialists.find((s) => s.id === appointment.specialist)?.name ||
                    'Clinic-guided selection'}
                </span>
              </p>
              <p>
                <strong>Updates consent</strong>
                <span>{appointment.notification_consent ? 'Opted in' : 'Not opted in'}</span>
              </p>
            </div>
            <label>
              Assign a published slot
              <select value={assign} onChange={(e) => setAssign(e.target.value)}>
                <option value="">Choose an available time</option>
                {free.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDate(s.date)} · {formatTime(s.time)} ·{' '}
                    {content.specialists.find((p) => p.id === s.specialist)?.name ||
                      'Clinic guided'}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="button button-small"
              disabled={!assign}
              onClick={() =>
                action(`/api/admin/appointments/${appointment.id}/slot`, 'PATCH', {
                  slotId: assign,
                })
              }
            >
              Assign time
            </button>
            <label>
              Update status
              <select
                value={appointment.status}
                onChange={(e) =>
                  action(`/api/admin/appointments/${appointment.id}`, 'PATCH', {
                    status: e.target.value,
                  })
                }
              >
                {['pending', 'confirmed', 'completed', 'cancelled'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {!appointment.slot_id && (
              <p className="field-hint">
                Assign a published slot before confirming a preference request.
              </p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="danger-link"
              onClick={async () => {
                if (
                  window.confirm('Permanently erase this appointment and its notification records?')
                ) {
                  await action(`/api/admin/appointments/${appointment.id}`, 'DELETE');
                  setSelected(null);
                }
              }}
            >
              <Trash2 size={14} /> Erase patient record
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Availability({
  overview: o,
  content,
  mutate,
}: {
  overview: Overview;
  content: Content;
  mutate: Function;
}) {
  const [date, setDate] = useState(istNow().slice(0, 10)),
    [times, setTimes] = useState(''),
    [specialist, setSpecialist] = useState(''),
    [notice, setNotice] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function publish(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const list = times
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await mutate('/api/admin/slots', 'POST', { date, times: list, specialist });
      setNotice('Availability published. Patients can now request these times.');
      setTimes('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const slots = o.slots.filter((s) => s.date === date);
  return (
    <div className="availability-layout">
      <section className="admin-panel">
        <span className="eyebrow">CLINIC-PUBLISHED AVAILABILITY</span>
        <h2>Make time for care.</h2>
        <p>
          Publish only appointment times your clinic can offer. All dates and times use India
          Standard Time.
        </p>
        <form onSubmit={publish}>
          <label>
            Appointment date
            <input
              type="date"
              min={istNow().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>
          <label>
            Specialist
            <select value={specialist} onChange={(e) => setSpecialist(e.target.value)}>
              <option value="">Clinic-guided selection</option>
              {content.specialists
                .filter((s) => s.published && s.verified)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Start times, separated by commas
            <input
              value={times}
              onChange={(e) => setTimes(e.target.value)}
              placeholder="09:00, 10:00, 11:00"
              required
            />
            <small>24-hour format. Each published start time accepts one active request.</small>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="success-text" role="status">
              {notice}
            </p>
          )}
          <button className="button" disabled={busy}>
            <Plus size={16} />
            {busy ? 'Publishing…' : 'Publish appointment times'}
          </button>
        </form>
      </section>
      <section className="admin-panel">
        <span className="eyebrow">{formatDate(date).toUpperCase()}</span>
        <h2>Your appointment calendar.</h2>
        {slots.length ? (
          <div className="slot-list">
            {slots.map((s) => {
              const appointment = o.appointments.find(
                (a) => a.slot_id === s.id && ['pending', 'confirmed'].includes(a.status),
              );
              return (
                <div key={s.id}>
                  <strong>{formatTime(s.time)}</strong>
                  <div>
                    <span>
                      {content.specialists.find((p) => p.id === s.specialist)?.name ||
                        'Clinic-guided'}
                    </span>
                    <small>
                      {appointment
                        ? `${appointment.name} · ${appointment.status}`
                        : s.enabled
                          ? 'Available for requests'
                          : 'Not published'}
                    </small>
                  </div>
                  <button
                    className={`status-badge ${s.enabled ? 'confirmed' : 'cancelled'}`}
                    disabled={Boolean(appointment)}
                    onClick={() =>
                      mutate(`/api/admin/slots/${s.id}`, 'PATCH', { enabled: !s.enabled }).catch(
                        () => {},
                      )
                    }
                  >
                    {appointment ? 'Reserved' : s.enabled ? 'Unpublish' : 'Publish'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Clock}
            title="A clear calendar."
            text="No times are published for this day. Use the form to add verified appointment availability."
          />
        )}
        <div className="admin-info">
          <CalendarDays size={20} />
          <p>
            Reserved slots remain attached to their appointment. Manage cancellations from
            Appointments to release the time.
          </p>
        </div>
      </section>
    </div>
  );
}
function Inquiries({ overview: o, mutate }: { overview: Overview; mutate: Function }) {
  return (
    <div className="inquiry-grid">
      {o.inquiries.length ? (
        o.inquiries.map((i) => (
          <div className="admin-panel inquiry-card" key={i.id}>
            <div>
              <span className="status-badge">{i.status}</span>
              <small>{new Date(i.created_at).toLocaleDateString('en-IN')}</small>
            </div>
            <h2>{i.name}</h2>
            <a href={`tel:${i.phone}`}>{i.phone}</a>
            <p>{i.message}</p>
            <div>
              <select
                aria-label={`Status of inquiry from ${i.name}`}
                value={i.status}
                onChange={(e) =>
                  mutate(`/api/admin/inquiries/${i.id}`, 'PATCH', { status: e.target.value }).catch(
                    () => {},
                  )
                }
              >
                {['new', 'contacted', 'closed'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                className="icon-button danger-link"
                aria-label={`Erase inquiry from ${i.name}`}
                onClick={() => {
                  if (window.confirm('Permanently erase this inquiry?'))
                    mutate(`/api/admin/inquiries/${i.id}`, 'DELETE').catch(() => {});
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))
      ) : (
        <section className="admin-panel">
          <EmptyState
            icon={MessageSquare}
            title="The conversation starts here."
            text="Website inquiries appear here with the contact details patients choose to share."
          />
        </section>
      )}
    </div>
  );
}
const fieldLabels: Record<string, string> = {
  name: 'Name',
  tagline: 'Tagline',
  phone: 'Clinic phone',
  instagram: 'Instagram username',
  address: 'Clinic address',
  email: 'Contact email (optional)',
  hours: 'Opening hours',
  mapsUrl: 'Google Maps directions URL',
  eyebrow: 'Hero eyebrow',
  headline: 'Hero headline',
  headlineAccent: 'Hero italic headline',
  description: 'Description',
  heroImage: 'Hero image',
  heroIllustrative: 'Hero is representative imagery',
  philosophyTitle: 'Philosophy heading',
  philosophyText: 'Philosophy copy',
  philosophyImage: 'Philosophy image',
  journeyTitle: 'Recovery journey heading',
  title: 'Title',
  siteUrl: 'Public website URL',
  subtitle: 'Eyebrow / subtitle',
  image: 'Image',
  focus: 'Areas of focus (one per line)',
  details: 'Treatment detail text',
  published: 'Published on the website',
  role: 'Role / specialization',
  qualifications: 'Verified qualifications',
  bio: 'Profile biography',
  verified: 'Information has been verified',
  caption: 'Image caption / alt text',
  illustrative: 'Representative stock image (hidden from clinic gallery)',
  category: 'Journal category',
  excerpt: 'Short introduction',
  body: 'Article body (blank lines separate paragraphs)',
  source: 'Source URL (HTTPS)',
  quote: 'Exact patient review',
  rating: 'Patient rating',
  consent: 'Permission to publish has been obtained',
  question: 'Question',
  answer: 'Answer',
  treatments: 'Treatment IDs (one per line)',
  id: 'URL identifier',
};
const longFields = new Set([
  'description',
  'address',
  'hours',
  'philosophyText',
  'philosophyTitle',
  'journeyTitle',
  'details',
  'bio',
  'body',
  'quote',
  'answer',
  'focus',
  'treatments',
]);
function EditorField({
  name,
  value,
  onChange,
  csrf,
}: {
  name: string;
  value: any;
  onChange: (v: any) => void;
  csrf: string;
}) {
  const [uploading, setUploading] = useState(false),
    [error, setError] = useState('');
  const image = /image/i.test(name);
  async function upload(file: File) {
    if (file.size > 4 * 1024 * 1024) {
      setError('Choose an image smaller than 4 MB.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const result = await api('/api/admin/uploads', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
        body: JSON.stringify({ data: base64 }),
      });
      onChange(result.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }
  if (typeof value === 'boolean')
    return (
      <label className="checkbox-label admin-check">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        <span>{fieldLabels[name] || name}</span>
      </label>
    );
  if (name === 'rating')
    return (
      <label className="editor-field">
        <span>{fieldLabels[name]}</span>
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}>
          <option value="">No rating supplied</option>
          {[5, 4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>
          ))}
        </select>
      </label>
    );
  return (
    <label className={`editor-field ${image ? 'image-field' : ''}`}>
      <span>{fieldLabels[name] || name}</span>
      {image && value && <img src={value} alt="Current image preview" />}
      {longFields.has(name) ? (
        <textarea
          rows={name === 'body' ? 10 : 4}
          value={Array.isArray(value) ? value.join('\n') : value}
          onChange={(e) =>
            onChange(
              Array.isArray(value) ? e.target.value.split('\n').filter(Boolean) : e.target.value,
            )
          }
        />
      ) : (
        <input
          type={name === 'email' ? 'email' : 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={name === 'id' ? 100 : 2000}
        />
      )}{' '}
      {image && (
        <span className="upload-control">
          <Upload size={15} />
          {uploading ? 'Optimizing image…' : 'Upload a photo (JPG, PNG, WebP · max 4 MB)'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
            }}
          />
        </span>
      )}
      {error && <small className="form-error">{error}</small>}
    </label>
  );
}
function ObjectEditor({
  kind,
  value,
  onChange,
  csrf,
}: {
  kind: string;
  value: any;
  onChange: (v: any) => void;
  csrf: string;
}) {
  return (
    <section className="admin-panel content-editor">
      <span className="eyebrow">
        {kind === 'seo' ? 'SEARCH & DISCOVERY' : 'THE DETAILS MAKE THE EXPERIENCE'}
      </span>
      <h2>
        {kind === 'home'
          ? 'Your homepage, in your words.'
          : kind === 'seo'
            ? 'Help the right people find you.'
            : 'A single source of clinic information.'}
      </h2>
      <p>
        {kind === 'seo'
          ? 'Set your real public HTTPS domain when deployed. The sitemap and clinic structured data use this value.'
          : 'Changes are saved together when you select Publish changes.'}
      </p>
      <div className="object-editor-grid">
        {Object.entries(value).map(([name, v]) => (
          <EditorField
            key={name}
            name={name}
            value={v}
            csrf={csrf}
            onChange={(next) => onChange({ ...value, [name]: next })}
          />
        ))}
      </div>
    </section>
  );
}
const emptyItems: Record<string, any> = {
  treatments: {
    id: '',
    title: '',
    subtitle: '',
    description: '',
    image: '',
    focus: [],
    details: '',
    published: false,
  },
  specialists: {
    id: '',
    name: '',
    role: '',
    qualifications: '',
    bio: '',
    image: '',
    treatments: [],
    verified: false,
    published: false,
  },
  gallery: { id: '', title: '', image: '', caption: '', illustrative: false },
  articles: {
    id: '',
    title: '',
    category: '',
    excerpt: '',
    body: '',
    image: '',
    source: '',
    published: false,
  },
  reviews: {
    id: '',
    name: '',
    quote: '',
    source: '',
    rating: undefined,
    verified: false,
    consent: false,
    published: false,
  },
  faqs: { question: '', answer: '' },
};
function CollectionEditor({
  kind,
  items,
  onChange,
  csrf,
  treatments,
}: {
  kind: string;
  items: any[];
  onChange: (items: any[]) => void;
  csrf: string;
  treatments: Content['treatments'];
}) {
  const [editing, setEditing] = useState<number | null>(null);
  useEffect(() => setEditing(null), [kind]);
  function change(index: number, name: string, value: any) {
    onChange(items.map((item, i) => (i === index ? { ...item, [name]: value } : item)));
  }
  return (
    <>
      <div className="collection-intro">
        <p>
          {kind === 'specialists'
            ? 'Publish only real team members with verified qualifications. Use only client-provided, verified profile photographs.'
            : kind === 'reviews'
              ? 'Use genuine reviews only. Verify the source and obtain permission before publishing.'
              : kind === 'gallery'
                ? 'Use only genuine, verified client-provided clinic photographs. Representative stock images are hidden from the public gallery.'
                : kind === 'articles'
                  ? 'Publish useful, accurate articles. Avoid medical claims or individual treatment advice.'
                  : 'Create, edit, and organize the content patients see.'}
        </p>
        <button
          className="button button-small"
          onClick={() => {
            const item = structuredClone(emptyItems[kind]);
            if ('id' in item) item.id = `${kind.slice(0, -1)}-${crypto.randomUUID().slice(0, 8)}`;
            onChange([...items, item]);
            setEditing(items.length);
          }}
        >
          <Plus size={16} /> Add{' '}
          {kind === 'faqs'
            ? 'question'
            : kind === 'gallery'
              ? 'image'
              : kind === 'reviews'
                ? 'story'
                : 'item'}
        </button>
      </div>
      {items.length ? (
        <div className="collection-list">
          {items.map((item, index) => (
            <section className="collection-item" key={`${kind}-${index}`}>
              <div className="collection-item-header">
                <span className="collection-number">{String(index + 1).padStart(2, '0')}</span>
                {item.image && <img src={item.image} alt="" />}
                <button onClick={() => setEditing(editing === index ? null : index)}>
                  <strong>{item.title || item.name || item.question || 'Untitled draft'}</strong>
                  <small>
                    {item.published === false
                      ? 'Draft'
                      : item.illustrative
                        ? 'Representative imagery'
                        : 'Website content'}
                  </small>
                </button>
                <div className="collection-order">
                  <button
                    disabled={index === 0}
                    aria-label="Move up"
                    onClick={() => {
                      const next = [...items];
                      [next[index - 1], next[index]] = [next[index], next[index - 1]];
                      onChange(next);
                      setEditing(null);
                    }}
                  >
                    ↑
                  </button>
                  <button
                    disabled={index === items.length - 1}
                    aria-label="Move down"
                    onClick={() => {
                      const next = [...items];
                      [next[index + 1], next[index]] = [next[index], next[index + 1]];
                      onChange(next);
                      setEditing(null);
                    }}
                  >
                    ↓
                  </button>
                </div>
                <button
                  className="icon-button"
                  aria-label="Remove item"
                  onClick={() => {
                    if (
                      window.confirm('Remove this item? The change takes effect when you publish.')
                    ) {
                      onChange(items.filter((_, i) => i !== index));
                      setEditing(null);
                    }
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              {editing === index && (
                <div className="collection-fields">
                  {kind === 'specialists' && (
                    <p className="field-hint">
                      Available treatment IDs: {treatments.map((t) => t.id).join(', ')}. Leave empty
                      to support all pathways.
                    </p>
                  )}
                  {Object.entries(kind === 'reviews' ? { ...item, rating: item.rating } : item).map(([name, value]) => (
                    <EditorField
                      key={name}
                      name={name}
                      value={value}
                      csrf={csrf}
                      onChange={(v) => change(index, name, v)}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <section className="admin-panel">
          <EmptyState
            icon={FileText}
            title="Make it authentically yours."
            text="No content has been added. Add verified information when it’s ready; nothing is fabricated for this section."
          />
        </section>
      )}
    </>
  );
}
function Notifications({
  content,
  overview: o,
  onChange,
  mutate,
}: {
  content: Content;
  overview: Overview;
  onChange: (v: any) => void;
  mutate: Function;
}) {
  const entries = [
    [
      'email',
      'Email notifications',
      Mail,
      'SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, CLINIC_NOTIFICATION_EMAIL',
    ],
    [
      'whatsapp',
      'WhatsApp notifications',
      MessageSquare,
      'WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME, WHATSAPP_LANGUAGE',
    ],
    [
      'concierge',
      'AI clinic concierge',
      Activity,
      'CONCIERGE_API_KEY, CONCIERGE_API_URL, CONCIERGE_MODEL',
    ],
  ] as const;
  return (
    <>
      <div className="admin-info">
        <LockKeyhole size={20} />
        <p>
          Provider credentials stay in server environment variables and are never exposed in this
          dashboard. Set them in your hosting environment or local .env file, restart the server,
          then enable the channel here.
        </p>
      </div>
      <div className="integration-grid">
        {entries.map(([key, title, Icon, variables]) => (
          <section className="admin-panel integration-card" key={key}>
            <div>
              <Icon size={23} strokeWidth={1.3} />
              <span className={`status-badge ${o.integrations[key] ? 'confirmed' : 'pending'}`}>
                {o.integrations[key] ? 'Credentials present' : 'Not configured'}
              </span>
            </div>
            <h2>{title}</h2>
            <p>
              {key === 'email'
                ? 'Appointment reference and status messages to the clinic, and to patients who opt in.'
                : key === 'whatsapp'
                  ? 'Requires an approved template with two body parameters: booking reference and status. Only opted-in patients receive updates.'
                  : 'An optional AI provider for administrative clinic questions. A built-in clinic guide works without credentials.'}
            </p>
            <code>{variables}</code>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={content.notifications[`${key}Enabled`]}
                onChange={(e) =>
                  onChange({ ...content.notifications, [`${key}Enabled`]: e.target.checked })
                }
              />
              <span>Enable {key === 'concierge' ? 'AI responses' : 'notifications'}</span>
            </label>
            <small>Credentials present does not verify provider delivery.</small>
          </section>
        ))}
      </div>
      <section className="admin-panel">
        <div className="panel-heading">
          <h2>Notification delivery</h2>
          <span className="eyebrow">REFERENCE-ONLY MESSAGES</span>
        </div>
        {o.notifications.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Event</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {o.notifications.map((n) => (
                  <tr key={n.id}>
                    <td>{n.channel}</td>
                    <td>{n.event}</td>
                    <td>
                      <span className="status-badge">{n.status}</span>
                    </td>
                    <td>{n.attempts}</td>
                    <td>
                      {n.error}
                      {n.status === 'failed' && (
                        <button
                          className="text-link"
                          onClick={() =>
                            mutate(`/api/admin/notifications/${n.id}/retry`, 'POST').catch(() => {})
                          }
                        >
                          Retry <RefreshCw size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Bell}
            title="Nothing in the queue."
            text="Delivery status appears here after enabled notification channels receive an appointment event."
          />
        )}
      </section>
    </>
  );
}

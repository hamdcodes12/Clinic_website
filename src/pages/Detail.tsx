import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ArrowUpRight } from 'lucide-react';
import { useContent, SectionLabel, Picture, Reveal, Arrow, useDocumentTitle } from '../lib';
export default function Detail({
  kind,
}: {
  kind: 'treatment' | 'specialist' | 'journal' | 'privacy';
}) {
  const { id } = useParams();
  const c = useContent();
  const treatment = c.treatments.find((t) => t.id === id),
    specialist = c.specialists.find((s) => s.id === id),
    article = c.articles.find((a) => a.id === id);
  const title =
    kind === 'treatment'
      ? treatment?.title
      : kind === 'specialist'
        ? specialist?.name
        : kind === 'journal'
          ? article?.title
          : 'Your privacy. Our care.';
  useDocumentTitle(`${title || 'Page not found'} — MS Physio Hub`);
  if (kind === 'privacy')
    return (
      <main id="main" className="article-page privacy-page">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back home
        </Link>
        <SectionLabel>PRIVACY & CARE</SectionLabel>
        <h1>
          Your privacy.
          <br />
          <em>Our care.</em>
        </h1>
        <p className="article-intro">
          A clear explanation of how this website handles your information.
        </p>
        <article className="article-body">
          <h2>What we collect</h2>
          <p>
            Appointment requests collect your name, telephone number, optional email address, chosen
            service, specialist preference, requested date and time, and your contact consent.
            Inquiry forms collect your name, phone number, and message. Please do not submit medical
            records or detailed health information through these forms or the concierge.
          </p>
          <h2>Why we collect it</h2>
          <p>
            The clinic uses these details to arrange appointments, answer inquiries, and contact you
            about your request. An online request does not establish a confirmed appointment.
            Optional notification consent covers appointment updates, not marketing.
          </p>
          <h2>Who can access it</h2>
          <p>
            Authorized clinic administrators can view submitted requests. If the clinic configures
            email or WhatsApp notifications and you opt in, the relevant provider processes the
            information needed to deliver your update. Administrative notifications to the clinic
            contain a reference and status, rather than medical information.
          </p>
          <h2>Concierge, maps, and fonts</h2>
          <p>
            The clinic guide answers administrative questions. If an AI provider is enabled,
            messages that require that service may be sent to it. Avoid sharing sensitive
            information. Google Maps loads only when you select “Load Google Maps.” Web fonts are
            served by Google Fonts, which receives the network information needed to deliver them.
          </p>
          <h2>Storage and security</h2>
          <p>
            Requests are stored in the clinic’s application database. Administrative access uses
            password protection and an expiring session cookie. The clinic is responsible for
            configuring secure hosting, backups, provider accounts, and a suitable retention policy
            before accepting live patient requests.
          </p>
          <h2>Your choices</h2>
          <p>
            You may choose not to provide an email address or receive optional electronic updates.
            Call the clinic to request access, correction, or deletion of your information. The
            administrator can erase appointment and inquiry records from the dashboard.
          </p>
          <h2>Contact</h2>
          <p>
            For privacy questions, contact {c.clinic.name} at{' '}
            <a href={`tel:${c.clinic.phone.replace(/\s/g, '')}`}>{c.clinic.phone}</a> or visit{' '}
            {c.clinic.address}
          </p>
        </article>
      </main>
    );
  if (!title)
    return (
      <main id="main" className="not-found">
        <h1>
          This page is taking
          <br />
          <em>a different path.</em>
        </h1>
        <Link to="/" className="button">
          Return home <Arrow />
        </Link>
      </main>
    );
  if (kind === 'journal' && article)
    return (
      <main id="main" className="article-page">
        <Link to="/#journal" className="back-link">
          <ArrowLeft size={16} /> The Movement Journal
        </Link>
        <SectionLabel>{article.category}</SectionLabel>
        <h1>{article.title}</h1>
        <p className="article-intro">{article.excerpt}</p>
        <figure>
          <Picture src={article.image} alt={article.id === 'your-first-visit' ? 'Physiotherapist assessing upper-back movement' : 'Hands guiding a simple rehabilitation exercise'} eager />
          <figcaption>
            Representative photography · general information, not individual medical advice.
          </figcaption>
        </figure>
        <article className="article-body">
          {article.body.split('\n\n').map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {article.source && (
            <a href={article.source} target="_blank" rel="noreferrer" className="text-link">
              Further reading from the source <Arrow />
            </a>
          )}
        </article>
        <div className="article-cta">
          <h2>
            Your questions,
            <br />
            <em>welcomed.</em>
          </h2>
          <Link to="/book" className="button">
            Start a conversation <Arrow />
          </Link>
        </div>
      </main>
    );
  const image = treatment?.image || specialist?.image;
  return (
    <main id="main" className="detail-page">
      <section className="detail-hero">
        <div>
          <Link to={kind === 'treatment' ? '/#treatments' : '/#specialists'} className="back-link">
            <ArrowLeft size={16} />
            {kind === 'treatment' ? 'Our treatments' : 'Our specialists'}
          </Link>
          <SectionLabel>
            {kind === 'treatment' ? treatment?.subtitle : specialist?.role}
          </SectionLabel>
          <h1>{title}</h1>
          <p>{treatment?.description || specialist?.qualifications}</p>
          <Link to={`/book${treatment ? `?treatment=${treatment.id}` : ''}`} className="button">
            Request a consultation <Arrow />
          </Link>
        </div>
        {image ? (
          <Picture
            src={image}
            alt={kind === 'treatment' ? `${title} represented by a professional rehabilitation photograph` : title}
            eager
          />
        ) : (
          <div className="profile-no-photo">MS</div>
        )}
      </section>
      <section className="detail-body section">
        <Reveal>
          <SectionLabel>A MORE PERSONAL APPROACH</SectionLabel>
          <h2>
            Care that starts
            <br />
            <em>with understanding.</em>
          </h2>
          {treatment && (
            <div className="focus-tags">
              {treatment.focus.map((f) => (
                <span key={f}>
                  <Check size={14} />
                  {f}
                </span>
              ))}
            </div>
          )}
        </Reveal>
        <Reveal>
          <p className="detail-description">{treatment?.details || specialist?.bio}</p>
          <div className="detail-note">
            <span className="eyebrow">BEFORE YOUR VISIT</span>
            <p>
              Bring relevant reports and any referral instructions. Contact the clinic to confirm
              suitability, appointment length, and current fees.
            </p>
            <a href={`tel:${c.clinic.phone.replace(/\s/g, '')}`} className="text-link">
              Speak with the clinic <Arrow />
            </a>
          </div>
        </Reveal>
      </section>
      <section className="detail-end">
        <span className="eyebrow">YOUR JOURNEY, AT YOUR PACE</span>
        <h2>
          Ready for your
          <br />
          <em>next chapter?</em>
        </h2>
        <Link
          to={`/book${treatment ? `?treatment=${treatment.id}` : ''}`}
          className="button button-ivory"
        >
          Begin your recovery <Arrow />
        </Link>
      </section>
    </main>
  );
}

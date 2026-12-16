import { Link } from 'react-router-dom';
import './about.css';
import { Phone, Mail, MapPin, Award, GraduationCap, Heart, Star, ArrowRight } from 'lucide-react';

const qualifications = [
  { code: 'BPT', label: 'Bachelor of Physiotherapy' },
  { code: 'MPT', label: 'Master of Physiotherapy' },
  { code: 'CCT', label: 'Certified Clinical Therapist' },
  { code: 'CDNT', label: 'Certified Dry Needling Therapist' },
  { code: 'CUPPING', label: 'Certified Cupping Therapy' },
];

const values = [
  {
    icon: Heart,
    title: 'Patient-First Care',
    text: 'Every treatment plan is built around you — your body, your goals, your pace.',
  },
  {
    icon: Award,
    title: 'Clinical Excellence',
    text: 'Evidence-based physiotherapy backed by postgraduate expertise and ongoing learning.',
  },
  {
    icon: Star,
    title: 'Lasting Results',
    text: 'We focus on restoring function and preventing re-injury, not just relieving pain.',
  },
];

export default function About() {
  return (
    <main className="about-page" id="main">

      {/* ── Hero ── */}
      <section className="about-hero">
        <div className="about-hero-inner">
          <div className="about-hero-label">
            <i />
            <span>ABOUT US</span>
          </div>
          <h1>
            Movement is<br />
            <em>medicine.</em>
          </h1>
          <p>
            MS Physio Hub is a dedicated physiotherapy &amp; rehabilitation clinic in Gurugram,
            founded on the belief that every patient deserves precise, compassionate and
            science-led care.
          </p>
          <Link className="button" to="/book">
            Book an Appointment <ArrowRight size={16} />
          </Link>
        </div>
        <div className="about-hero-visual">
          <img src="/images/logo.png" alt="MS Physio Hub" className="about-logo-hero" />
        </div>
      </section>

      {/* ── Doctor Profile ── */}
      <section className="about-doctor section">
        <div className="about-doctor-card">
          <div className="about-doctor-portrait">
            <img
              src="/images/founder-mohd-sadiq.png"
              alt="Dr. Mohd Sadiq (PT), founder and lead physiotherapist at MS Physio Hub"
              width="337"
              height="642"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="about-doctor-info">
            <span className="eyebrow">FOUNDER &amp; LEAD PHYSIOTHERAPIST</span>
            <h2>Dr. Mohd Sadiq <em>(PT)</em></h2>
            <p className="about-doctor-title">Physiotherapist &amp; Rehabilitation Specialist</p>
            <p className="about-doctor-bio">
              Dr. Mohd Sadiq is a highly qualified physiotherapist with both bachelor's and
              master's degrees in physiotherapy, complemented by advanced certifications in
              clinical therapy, dry needling and cupping therapy. He combines rigorous clinical
              training with a compassionate approach — listening carefully, diagnosing precisely, and
              designing rehabilitation programmes that fit each patient's life.
            </p>

            {/* Qualifications */}
            <div className="about-quals">
              <span className="about-quals-label">
                <GraduationCap size={15} /> Qualifications
              </span>
              <div className="about-quals-grid">
                {qualifications.map(({ code, label }) => (
                  <div key={code} className="about-qual-item">
                    <strong>{code}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className="about-values section">
        <div className="about-values-heading">
          <div className="section-label">
            <span>02</span><i /><span>OUR PHILOSOPHY</span>
          </div>
          <h2>Why patients<br /><em>choose us</em></h2>
        </div>
        <div className="about-values-grid">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="about-value-card">
              <Icon size={28} strokeWidth={1.4} />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Clinic Info ── */}
      <section className="about-clinic section">
        <div className="about-clinic-inner">
          <div className="about-clinic-copy">
            <div className="section-label">
              <span>03</span><i /><span>THE CLINIC</span>
            </div>
            <h2>MS Physio<br /><em>Hub</em></h2>
            <p>
              Located in MRG Bazaar, Sector 93, Gurugram, MS Physio Hub is a modern
              physiotherapy and rehabilitation clinic equipped to treat a wide range of
              musculoskeletal, neurological and sports injuries. We offer personalised,
              one-on-one sessions in a calm, clinical environment.
            </p>
            <Link className="button" to="/book">
              Request an appointment <ArrowRight size={15} />
            </Link>
          </div>

          <div className="about-contact-cards">
            <a href="tel:+917983764351" className="about-contact-card">
              <Phone size={20} strokeWidth={1.5} />
              <div>
                <strong>Call Us</strong>
                <span>+91 7983764351</span>
              </div>
            </a>
            <a href="mailto:msphysiohub220@gmail.com" className="about-contact-card">
              <Mail size={20} strokeWidth={1.5} />
              <div>
                <strong>Email</strong>
                <span>msphysiohub220@gmail.com</span>
              </div>
            </a>
            <a
              href="https://maps.google.com/?q=Shop+No.+G-27,+MRG+Bazaar,+Sector+93,+Gurugram"
              target="_blank"
              rel="noreferrer"
              className="about-contact-card"
            >
              <MapPin size={20} strokeWidth={1.5} />
              <div>
                <strong>Visit Us</strong>
                <span>Shop No. G-27, MRG Bazaar,<br />Sector 93, Gurugram – 122505,<br />Haryana, India</span>
              </div>
            </a>
          </div>
        </div>
      </section>

    </main>
  );
}

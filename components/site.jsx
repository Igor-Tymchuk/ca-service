"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Camera,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  ThumbsUp,
  X,
} from "lucide-react";
import { contact, copy, services } from "@/lib/content";
import ContactForm from "./contact-form";
import { AccidentRepairs, OpeningHours } from "./business-info";
import { businessCopy, social, withLang } from "@/lib/business";
import "./business.css";
const Facebook = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.973h-1.513c-1.49 0-1.956.93-1.956 1.885v2.263h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
  </svg>
);

export default function Site() {
  const [lang, setLang] = useState("pl");
  const [menu, setMenu] = useState(false);
  const [service, setService] = useState("");
  const t = copy[lang];
  const reduced = useReducedMotion();
  useEffect(() => {
    const stored = localStorage.getItem("ca-language");
    if (copy[stored]) setLang(stored);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("ca-language", lang);
    document.title =
      lang === "pl"
        ? "CA SERWIS | Blacharstwo i lakiernictwo Lubin"
        : lang === "de"
          ? "CA SERWIS | Karosserie und Lackierung Lubin"
          : "CA SERWIS | Кузовной ремонт и покраска в Любине";
  }, [lang]);
  const open = (selectedService = "") => {
    if (selectedService) setService(selectedService);
    setMenu(false);
    document.getElementById("zapytanie")?.scrollIntoView({
      behavior: reduced ? "instant" : "smooth",
      block: "start",
    });
  };
  const reveal = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.55 },
      };
  // Accident repair category from lib/content, used to preselect the inquiry form.
  const accidentService = services.find((s) =>
    /powypad|wypad|accident|collision/i.test(`${s.id} ${s.pl}`),
  )?.id;
  const mapUrl = withLang(contact.map, lang);
  const links = ["#start", "#uslugi", "#o-nas", "#kontakt"];
  return (
    <>
      <header
        className="header"
        onKeyDown={(event) => {
          if (event.key === "Escape") setMenu(false);
        }}
      >
        <div className="header-inner">
          <a href="#start" className="brand" aria-label="CA SERWIS">
            <img src={contact.logo} alt="CA SERWIS" />
          </a>
          <nav className="desktop-nav" aria-label="Nawigacja">
            {t.nav.map((label, i) => (
              <a key={label} href={links[i]}>
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <div className="languages" aria-label="Language">
              {["pl", "de", "ru"].map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={l === lang ? "active" : ""}
                  aria-pressed={l === lang}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="button button-small" onClick={() => open()}>
              {t.cta}
              <ArrowRight size={16} />
            </button>
            <a
              className="phone-icon"
              href={contact.phoneHref}
              aria-label={t.phone}
            >
              <Phone size={20} />
            </a>
            <button
              className="menu-button"
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
              aria-controls="mobile-navigation"
              aria-label={menu ? t.close : t.menu}
            >
              <motion.span
                animate={{ rotate: menu ? 90 : 0 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                aria-hidden="true"
              >
                {menu ? <X /> : <Menu />}
              </motion.span>
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.nav
              id="mobile-navigation"
              className="mobile-nav"
              initial={reduced ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
              aria-label={t.menu}
            >
              {t.nav.map((label, i) => (
                <a key={label} href={links[i]} onClick={() => setMenu(false)}>
                  {label}
                </a>
              ))}
              <button className="button" onClick={() => open()}>
                {t.cta}
                <ArrowRight size={16} />
              </button>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <main>
        <section id="start" className="hero">
          <div className="hero-image" />
          <div className="hero-overlay" />
          <div className="hero-content wrap">
            <motion.div
              {...(reduced
                ? {}
                : {
                    initial: { opacity: 0, y: 20 },
                    animate: { opacity: 1, y: 0 },
                    transition: { duration: 0.7 },
                  })}
              className="hero-copy"
            >
              <div className="eyebrow">
                <span className="red-line" />
                {t.eyebrow}
              </div>
              <h1>
                {t.hero}
                <br />
                <em>{t.heroAccent.replace(/\.$/, "")}</em>
              </h1>
              <p>{t.intro}</p>
              <ul className="hero-services">
                {businessCopy[lang].heroLine.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div className="hero-buttons">
                <a href="#uslugi" className="button">
                  {t.discover}
                  <ArrowRight size={18} />
                </a>
                <button
                  className="button button-outline"
                  onClick={() => open()}
                >
                  {t.cta}
                </button>
              </div>
            </motion.div>
            {/* <div className="hero-bottom">
              <a href="#uslugi">
                <span className="scroll-icon">
                  <ArrowDown size={15} />
                </span>
                {t.scroll}
              </a>
              <span>
                CA SERWIS <span className="slash">/</span> LUBIN, POLSKA
              </span>
            </div> */}
          </div>
        </section>
        <section id="uslugi" className="section wrap">
          <motion.div {...reveal} className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {t.serviceLabel}
              </div>
              <h2>{t.services}</h2>
            </div>
            <p>{t.serviceIntro}</p>
          </motion.div>
          <div className="service-grid">
            {services.map((s, i) => (
              <motion.article
                key={`service-${s.id}`}
                {...reveal}
                className="service-card"
              >
                <div className="service-image">
                  <img
                    src={s.image}
                    alt={s[lang]}
                    loading="lazy"
                    style={{ objectPosition: i % 2 ? "center" : "70% center" }}
                  />
                  <span className="service-index">0{i + 1}</span>
                </div>
                <div className="service-body">
                  <div className="service-accent" />
                  <h3>{s[lang]}</h3>
                  <p>{s.description[lang]}</p>
                  <button onClick={() => open(s.id)}>
                    {t.ask}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
        <AccidentRepairs lang={lang} onAsk={() => open(accidentService)} />
        <section id="o-nas" className="about-section">
          <div className="wrap about-grid">
            <motion.div {...reveal} className="about-image">
              <img
                src="/workshop-detail.png"
                alt="Prace lakiernicze w warsztacie samochodowym"
                loading="lazy"
              />
              <div className="image-tag">
                CA SERWIS <span>/</span> LUBIN
              </div>
            </motion.div>
            <motion.div {...reveal} className="about-copy">
              <div className="eyebrow">
                <span className="red-line" />
                {t.aboutLabel}
              </div>
              <h2>{t.about.replace(/\.$/, "")}</h2>
              <p>{t.aboutText}</p>
              <button className="button button-outline" onClick={() => open()}>
                {t.cta}
                <ArrowRight size={17} />
              </button>
            </motion.div>
          </div>
        </section>
        <section className="callout">
          <div className="wrap callout-inner">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                CA SERWIS / LUBIN
              </div>
              <h2>{t.callout}</h2>
              <p>{t.calloutText}</p>
            </div>
            <button className="button" onClick={() => open()}>
              {t.cta}
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
        <ContactForm
          t={t}
          lang={lang}
          service={service}
          onServiceChange={setService}
        />
        <section id="kontakt" className="section wrap">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {t.contactLabel}
              </div>
              <h2>{t.contact}</h2>
            </div>
          </div>
          <div className="contact-grid">
            <a href={mapUrl} target="_blank" rel="noreferrer">
              <MapPin />
              <div>
                <small>{t.address}</small>
                <strong>{contact.address}</strong>
              </div>
              <ArrowRight />
            </a>
            <a href={contact.phoneHref}>
              <Phone />
              <div>
                <small>{t.phone}</small>
                <strong>{contact.phone}</strong>
              </div>
              <ArrowRight />
            </a>
            <a href={contact.instagram} target="_blank" rel="noreferrer">
              <Camera />
              <div>
                <small>Instagram</small>
                <strong>@CA_SERWIS.PL</strong>
              </div>
              <ArrowRight />
            </a>
            {social.facebook && (
              <a href={social.facebook} target="_blank" rel="noreferrer">
                <Facebook />
                <div>
                  <small>Facebook</small>
                  <strong>CA SERWIS</strong>
                </div>
                <ArrowRight />
              </a>
            )}
            {social.whatsapp && (
              <a href={social.whatsapp} target="_blank" rel="noreferrer">
                <MessageCircle />
                <div>
                  <small>WhatsApp</small>
                  <strong>+48 780 528 471</strong>
                </div>
                <ArrowRight />
              </a>
            )}
          </div>
          <OpeningHours lang={lang} />
          <div className="location-map">
            <div className="map-frame">
              <iframe
                key={lang}
                title={`${t.address}: ${contact.address}`}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(`${contact.address}, Polska`)}&hl=${lang}&z=16&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                tabIndex={-1}
              />
              {/* Transparent link over the map: any click opens the CA SERWIS point. */}
              <a
                className="map-link"
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`CA SERWIS: ${contact.address} (Google Maps)`}
              />
            </div>
            <div className="location-map-footer">
              <div>
                <span>{t.address}</span>
                <strong>{contact.address}</strong>
              </div>
              <a href={mapUrl} target="_blank" rel="noreferrer">
                {lang === "pl"
                  ? "Otwórz w Google Maps"
                  : lang === "de"
                    ? "In Google Maps öffnen"
                    : "Открыть в Google Maps"}{" "}
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap footer-top">
          <div>
            <img src={contact.logo} alt="CA SERWIS" className="footer-logo" />
            <p>{contact.address}</p>
            <OpeningHours lang={lang} />
          </div>
          <div className="footer-nav">
            {t.nav.map((x, i) => (
              <a key={x} href={links[i]}>
                {x}
              </a>
            ))}
          </div>
          <div className="footer-contact">
            <a href={contact.phoneHref}>
              <Phone size={16} aria-hidden="true" />
              {contact.phone}
            </a>
            <a
              href={contact.instagram}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img src="/instagram.svg" alt="" aria-hidden="true" />
              @CA_SERWIS.PL
            </a>
            <a href={social.facebook} target="_blank" rel="noopener noreferrer">
              <Facebook />
              CA Serwis
            </a>
            <a href={social.whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              WhatsApp
            </a>
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              <ShieldCheck size={16} aria-hidden="true" />
              {t.privacy}
            </a>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>
            © {new Date().getFullYear()} CA SERWIS. {t.rights}
          </span>
          <span>Created by TYMCHUK-DIGITAL</span>
        </div>
      </footer>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { businessCopy, getStatus } from "@/lib/business";

export function OpeningHours({ lang }) {
  const b = businessCopy[lang];
  // Computed after mount so server and client HTML match.
  const [status, setStatus] = useState(null);
  useEffect(() => {
    const update = () => setStatus(getStatus());
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hours">
      <h3>{b.hoursTitle}</h3>
      {status && (
        <p className={status.open ? "hours-status is-open" : "hours-status"}>
          <span aria-hidden="true" />
          <strong>{status.open ? b.openNow : b.closedNow}</strong>
          {b[status.next]}
        </p>
      )}
      <dl>
        <div>
          <dt>{b.weekdays}</dt>
          <dd>08:00–18:00</dd>
        </div>
        <div>
          <dt>{b.sunday}</dt>
          <dd>{b.closedDay}</dd>
        </div>
      </dl>
    </div>
  );
}

export function AccidentRepairs({ lang, onAsk }) {
  const b = businessCopy[lang];
  return (
    <section id="oc-ac" className="section wrap">
      <div className="accident">
        <div>
          <div className="eyebrow">
            <span className="red-line" />
            {b.label}
          </div>
          <h2 style={{ marginTop: 17 }}>{b.heading}</h2>
          <p>{b.text}</p>
          <button className="button" onClick={onAsk}>
            {b.cta}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        <ul>
          {b.features.map((feature) => (
            <li key={feature}>
              <Check size={20} aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

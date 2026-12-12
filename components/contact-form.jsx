"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  FileVideo,
  MessageSquare,
  Phone,
  UploadCloud,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { services } from "@/lib/content";

const allowed = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
];

function FilePreview({ file }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? (
    file.type.startsWith("image/") ? (
      <img src={url} alt="" />
    ) : (
      <video src={url} muted playsInline preload="metadata" />
    )
  ) : (
    <FileVideo size={17} />
  );
}

export default function ContactForm({ t, lang, service, onServiceChange }) {
  const input = useRef(null);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  function addFiles(incoming) {
    const list = [...files, ...incoming];
    if (
      list.length > 10 ||
      list.some((file) => !allowed.includes(file.type)) ||
      list.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024
    ) {
      setError(t.fileError);
      return;
    }
    setFiles(list);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    setError("");
    const data = new FormData(form);
    files.forEach((file) => data.append("files", file));
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        body: data,
      });
      if (!response.ok) throw new Error("send failed");
      form.reset();
      onServiceChange("");
      setFiles([]);
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError(t.error);
    }
  }

  return (
    <section
      id="zapytanie"
      className="request-section"
      aria-labelledby="request-title"
    >
      <div className="wrap request-wrap">
        {status === "sent" ? (
          <div className="request-success" role="status">
            <div className="eyebrow">
              <span className="red-line" />
              CA SERWIS / LUBIN
            </div>
            <h2 id="request-title" className="font-serif">
              {t.cta}
            </h2>
            <p>{t.sent}</p>
            <button
              className="button"
              type="button"
              onClick={() => setStatus("idle")}
            >
              {t.cta}
              <ArrowRight size={18} />
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="request-form">
            <div className="request-intro">
              <div className="eyebrow">
                <span className="red-line" />
                CA SERWIS / LUBIN
              </div>
              <h2 id="request-title" className="font-serif">
                {t.cta}
              </h2>
              <p className="request-description">{t.formIntro}</p>
              <div
                className="upload-area"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addFiles([...event.dataTransfer.files]);
                }}
              >
                <UploadCloud size={24} />
                <strong>{t.upload}</strong>
                <p>{t.uploadHint}</p>
                <button type="button" onClick={() => input.current?.click()}>
                  {t.uploadAction}
                </button>
                <small>{t.limits}</small>
                <input
                  ref={input}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles([...event.target.files]);
                    event.target.value = "";
                  }}
                />
              </div>
              <div className="file-count">{files.length}/10</div>
              {files.length > 0 && (
                <div className="file-list">
                  {files.map((file, index) => (
                    <div className="file-item" key={`${file.name}-${index}`}>
                      <FilePreview file={file} />
                      <span>{file.name}</span>
                      <button
                        type="button"
                        aria-label={`${t.remove}: ${file.name}`}
                        onClick={() =>
                          setFiles(files.filter((_, i) => i !== index))
                        }
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="request-fields">
              <div className="form-grid">
                <label>
                  {t.name}
                  <span className="input-wrap">
                    <UserRound size={18} />
                    <input
                      name="name"
                      required
                      maxLength={80}
                      autoComplete="name"
                      placeholder={t.name}
                    />
                  </span>
                </label>
                <label>
                  {t.number}
                  <span className="input-wrap">
                    <Phone size={18} />
                    <input
                      name="phone"
                      type="tel"
                      required
                      minLength={7}
                      maxLength={30}
                      autoComplete="tel"
                      placeholder="+48"
                    />
                  </span>
                </label>
              </div>
              <label>
                {t.select}
                <span className="input-wrap">
                  <Wrench size={18} />
                  <select
                    name="service"
                    required
                    value={service}
                    onChange={(event) => onServiceChange(event.target.value)}
                  >
                    <option value="">{t.select}</option>
                    {services.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item[lang]}
                      </option>
                    ))}
                    <option value="other">{t.other}</option>
                  </select>
                </span>
              </label>
              <label>
                {t.message}
                <span className="input-wrap textarea-wrap">
                  <MessageSquare size={18} />
                  <textarea
                    name="message"
                    required
                    maxLength={2000}
                    rows={3}
                    placeholder={t.message}
                  />
                </span>
              </label>
              <label className="consent">
                <input type="checkbox" name="consent" required />
                <span>
                  {t.consent}{" "}
                  <a href="/privacy" target="_blank">
                    {t.privacy}
                  </a>
                </span>
              </label>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <button className="button submit" disabled={status === "sending"}>
                {status === "sending" ? t.sending : t.send}
                <ArrowRight size={18} />
              </button>
              <p className="form-note">{t.note}</p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

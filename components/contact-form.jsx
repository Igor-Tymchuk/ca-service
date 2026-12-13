"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  FileImage,
  FileVideo,
  File,
  MessageSquare,
  Phone,
  UploadCloud,
  UserRound,
  Wrench,
  X,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { services } from "@/lib/content";

const allowed = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
];

const messages = {
  pl: {
    success: "Wiadomość została wysłana pomyślnie!",
    error: "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
    invalid: "Nieobsługiwany format pliku.",
    tooMany: "Możesz dodać maksymalnie 10 plików.",
  },
  de: {
    success: "Nachricht erfolgreich gesendet!",
    error: "Nachricht konnte nicht gesendet werden. Bitte erneut versuchen.",
    invalid: "Nicht unterstütztes Dateiformat.",
    tooMany: "Sie können maximal 10 Dateien hinzufügen.",
  },
  ru: {
    success: "Сообщение успешно отправлено!",
    error: "Не удалось отправить сообщение. Попробуйте ещё раз.",
    invalid: "Неподдерживаемый формат файла.",
    tooMany: "Можно добавить не более 10 файлов.",
  },
};

function FilePreview({ file }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (file.type.startsWith("image/")) {
    return url ? (
      <img src={url} alt={file.name} className="file-thumbnail" />
    ) : (
      <FileImage size={24} />
    );
  }

  if (file.type.startsWith("video/")) {
    return (
      <div className="file-icon">
        <FileVideo size={26} />
      </div>
    );
  }

  return (
    <div className="file-icon">
      <File size={26} />
    </div>
  );
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ContactForm({ t, lang, service, onServiceChange }) {
  const input = useRef(null);
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState("idle");

  const localized = messages[lang] || messages.pl;

  function addFiles(incoming) {
    const selected = incoming.filter(
      (file) => allowed.includes(file.type) && file.size > 0,
    );

    if (selected.length !== incoming.length) {
      toast.error(localized.invalid);
    }

    if (!selected.length) return;

    if (files.length + selected.length > 10) {
      toast.error(localized.tooMany);
      return;
    }

    setFiles((current) => [...current, ...selected]);
  }

  function removeFile(index) {
    setFiles((current) => current.filter((_, i) => i !== index));
  }

  async function submit(event) {
    event.preventDefault();

    if (status === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);

    // Мова сайту для Telegram і серверних відповідей
    data.set("lang", lang);

    // Вкладення
    files.forEach((file) => {
      data.append("files", file);
    });

    setStatus("sending");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "x-site-language": lang,
        },
        body: data,
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.message || localized.error);
      }

      toast.success(result.message || localized.success);

      form.reset();
      setFiles([]);
      onServiceChange("");
      setStatus("idle");
    } catch (error) {
      toast.error(error.message || localized.error);
      setStatus("idle");
    }
  }

  return (
    <section
      id="zapytanie"
      className="request-section"
      aria-labelledby="request-title"
    >
      <div className="wrap request-wrap">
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

            {/* Upload */}
            <div
              className="upload-area"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (status !== "sending") {
                  addFiles([...event.dataTransfer.files]);
                }
              }}
            >
              <UploadCloud size={28} />

              <strong>{t.upload}</strong>

              <p>{t.uploadHint}</p>

              <button
                type="button"
                disabled={status === "sending"}
                onClick={() => input.current?.click()}
              >
                {t.uploadAction}
              </button>

              <input
                ref={input}
                type="file"
                accept={allowed.join(",")}
                multiple
                hidden
                disabled={status === "sending"}
                onChange={(event) => {
                  addFiles([...event.target.files]);
                  event.target.value = "";
                }}
              />
            </div>

            {/* Attached files */}
            {files.length > 0 && (
              <div className="file-list">
                {files.map((file, index) => (
                  <div className="file-item" key={`${file.name}-${index}`}>
                    <div className="file-preview">
                      <FilePreview file={file} />
                    </div>

                    <div className="file-info">
                      <span className="file-name" title={file.name}>
                        {file.name}
                      </span>

                      <small>{formatSize(file.size)}</small>
                    </div>

                    <button
                      type="button"
                      className="file-remove"
                      aria-label={`${t.remove}: ${file.name}`}
                      disabled={status === "sending"}
                      onClick={() => removeFile(index)}
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form fields */}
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
                    disabled={status === "sending"}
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
                    disabled={status === "sending"}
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
                  disabled={status === "sending"}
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
                  disabled={status === "sending"}
                />
              </span>
            </label>

            <label className="consent">
              <input
                type="checkbox"
                name="consent"
                required
                disabled={status === "sending"}
              />

              <span>
                {t.consent}{" "}
                <a href="/privacy" target="_blank">
                  {t.privacy}
                </a>
              </span>
            </label>

            <button
              className="button submit"
              type="submit"
              disabled={status === "sending"}
            >
              {status === "sending" ? t.sending : t.send}

              {status === "sending" ? (
                <span className="submit-loader" />
              ) : (
                <ArrowRight size={18} />
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

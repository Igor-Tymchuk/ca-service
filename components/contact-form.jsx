"use client";

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import {
  ArrowRight,
  FileImage,
  MessageSquare,
  Phone,
  UploadCloud,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { services } from "@/lib/content";

const allowed = ["image/jpeg", "image/png", "image/webp"];

const MAX_FILES = 10;
const MAX_FILE_SIZE = 450 * 1024;

const messages = {
  pl: {
    success: "Wiadomość została wysłana pomyślnie!",
    error: "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
    invalid: "Dozwolone są tylko zdjęcia JPG, PNG i WebP.",
    tooMany: "Możesz dodać maksymalnie 10 zdjęć.",
    compression: "Nie udało się przygotować zdjęcia. Spróbuj innego pliku.",
    compressing: "Przygotowywanie zdjęć...",
    tooLarge: "Zdjęcie jest zbyt duże nawet po kompresji.",
    serverError: "Serwer zwrócił nieprawidłową odpowiedź.",
  },
  de: {
    success: "Nachricht erfolgreich gesendet!",
    error: "Nachricht konnte nicht gesendet werden. Bitte erneut versuchen.",
    invalid: "Nur JPG-, PNG- und WebP-Bilder sind erlaubt.",
    tooMany: "Sie können maximal 10 Fotos hinzufügen.",
    compression:
      "Das Foto konnte nicht verarbeitet werden. Bitte versuchen Sie eine andere Datei.",
    compressing: "Fotos werden vorbereitet...",
    tooLarge: "Das Foto ist auch nach der Komprimierung zu groß.",
    serverError: "Der Server hat eine ungültige Antwort zurückgegeben.",
  },
  ru: {
    success: "Сообщение успешно отправлено!",
    error: "Не удалось отправить сообщение. Попробуйте ещё раз.",
    invalid: "Разрешены только фотографии JPG, PNG и WebP.",
    tooMany: "Можно добавить не более 10 фотографий.",
    compression: "Не удалось обработать фотографию. Попробуйте другой файл.",
    compressing: "Подготовка фотографий...",
    tooLarge: "Фотография слишком большая даже после сжатия.",
    serverError: "Сервер вернул некорректный ответ.",
  },
};

function FilePreview({ file }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url ? (
    <img src={url} alt={file.name} className="file-thumbnail" />
  ) : (
    <FileImage size={24} />
  );
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getCompressedName(name) {
  const baseName = name.replace(/\.[^/.]+$/, "");
  return `${baseName}.jpg`;
}

async function compressImage(file) {
  const options = {
    maxSizeMB: 0.35,
    maxWidthOrHeight: 1920,
    initialQuality: 0.82,
    maxIteration: 20,
    useWebWorker: true,
    fileType: "image/jpeg",
    alwaysKeepResolution: false,
  };

  let compressed = await imageCompression(file, options);

  // Якщо файл не вклався в цільовий розмір,
  // пробуємо сильніше стиснути його.
  if (compressed.size > MAX_FILE_SIZE) {
    compressed = await imageCompression(file, {
      maxSizeMB: 0.25,
      maxWidthOrHeight: 1600,
      initialQuality: 0.7,
      maxIteration: 25,
      useWebWorker: true,
      fileType: "image/jpeg",
      alwaysKeepResolution: false,
    });
  }

  if (compressed.size > MAX_FILE_SIZE) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  return new File([compressed], getCompressedName(file.name), {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

export default function ContactForm({ t, lang, service, onServiceChange }) {
  const input = useRef(null);

  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState("idle");
  const [processing, setProcessing] = useState(false);

  const localized = messages[lang] || messages.pl;
  const isBusy = status === "sending" || processing;

  async function addFiles(incoming) {
    if (isBusy) return;

    const selected = incoming.filter(
      (file) => allowed.includes(file.type) && file.size > 0,
    );

    if (selected.length !== incoming.length) {
      toast.error(localized.invalid);
    }

    if (!selected.length) return;

    if (files.length + selected.length > MAX_FILES) {
      toast.error(localized.tooMany);
      return;
    }

    setProcessing(true);

    const compressedFiles = [];

    try {
      for (const file of selected) {
        try {
          const compressed = await compressImage(file);
          compressedFiles.push(compressed);
        } catch (error) {
          if (error.message === "IMAGE_TOO_LARGE") {
            toast.error(`${file.name}: ${localized.tooLarge}`);
          } else {
            console.error("IMAGE COMPRESSION ERROR:", error);
            toast.error(`${file.name}: ${localized.compression}`);
          }
        }
      }

      if (compressedFiles.length) {
        setFiles((current) => {
          const available = MAX_FILES - current.length;

          if (compressedFiles.length > available) {
            toast.error(localized.tooMany);
            return [...current, ...compressedFiles.slice(0, available)];
          }

          return [...current, ...compressedFiles];
        });
      }
    } finally {
      setProcessing(false);
    }
  }

  function removeFile(index) {
    setFiles((current) => current.filter((_, i) => i !== index));
  }

  async function submit(event) {
    event.preventDefault();

    if (isBusy) return;

    const form = event.currentTarget;
    const data = new FormData(form);

    data.set("lang", lang);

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

      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        console.error("INVALID API RESPONSE:", {
          status: response.status,
          body: responseText.slice(0, 1000),
        });

        throw new Error(localized.serverError);
      }

      if (!response.ok || !result.ok) {
        throw new Error(result.message || localized.error);
      }

      toast.success(result.message || localized.success);

      form.reset();
      setFiles([]);
      onServiceChange("");
    } catch (error) {
      console.error("CONTACT FORM ERROR:", error);
      toast.error(error.message || localized.error);
    } finally {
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

            <div
              className="upload-area"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();

                if (!isBusy) {
                  addFiles([...event.dataTransfer.files]);
                }
              }}
            >
              <UploadCloud size={28} />

              <strong>{t.upload}</strong>

              <p>{processing ? localized.compressing : t.uploadHint}</p>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => input.current?.click()}
              >
                {processing ? localized.compressing : t.uploadAction}
              </button>

              <input
                ref={input}
                type="file"
                accept={allowed.join(",")}
                multiple
                hidden
                disabled={isBusy}
                onChange={(event) => {
                  addFiles([...event.target.files]);
                  event.target.value = "";
                }}
              />
            </div>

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
                      disabled={isBusy}
                      onClick={() => removeFile(index)}
                    >
                      <X size={18} />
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
                    disabled={isBusy}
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
                    disabled={isBusy}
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
                  disabled={isBusy}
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
                  disabled={isBusy}
                />
              </span>
            </label>

            <label className="consent">
              <input
                type="checkbox"
                name="consent"
                required
                disabled={isBusy}
              />

              <span>
                {t.consent}{" "}
                <a href="/privacy" target="_blank" rel="noreferrer">
                  {t.privacy}
                </a>
              </span>
            </label>

            <button className="button submit" type="submit" disabled={isBusy}>
              {isBusy
                ? processing
                  ? localized.compressing
                  : t.sending
                : t.send}

              {isBusy ? (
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

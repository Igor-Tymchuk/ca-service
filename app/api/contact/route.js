import { services } from "@/lib/content";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_FILES = 10;

const allowed = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
]);

const translations = {
  pl: {
    title: "🔴 NOWE ZAPYTANIE — CA SERWIS",
    number: "Numer",
    name: "Imię",
    phone: "Telefon",
    service: "Usługa",
    message: "Wiadomość",
    files: "Załączniki",
    attachment: "Załącznik do zgłoszenia",
    success: "Wiadomość została wysłana pomyślnie!",
    error: "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
    unavailable: "Usługa chwilowo niedostępna.",
  },
  de: {
    title: "🔴 NEUE ANFRAGE — CA SERWIS",
    number: "Nummer",
    name: "Name",
    phone: "Telefon",
    service: "Dienstleistung",
    message: "Nachricht",
    files: "Anhänge",
    attachment: "Anhang zur Anfrage",
    success: "Nachricht erfolgreich gesendet!",
    error: "Nachricht konnte nicht gesendet werden. Bitte erneut versuchen.",
    unavailable: "Der Dienst ist vorübergehend nicht verfügbar.",
  },
  ru: {
    title: "🔴 НОВАЯ ЗАЯВКА — CA SERWIS",
    number: "Номер",
    name: "Имя",
    phone: "Телефон",
    service: "Услуга",
    message: "Сообщение",
    files: "Вложения",
    attachment: "Вложение к заявке",
    success: "Сообщение успешно отправлено!",
    error: "Не удалось отправить сообщение. Попробуйте ещё раз.",
    unavailable: "Сервис временно недоступен.",
  },
};

const attempts = new Map();

function limit(ip) {
  const now = Date.now();

  for (const [key, value] of attempts) {
    if (value.until < now) attempts.delete(key);
  }

  const current = attempts.get(ip);

  if (current && current.count >= 3) return false;

  attempts.set(ip, {
    count: (current?.count || 0) + 1,
    until: current?.until || now + 600000,
  });

  return true;
}

async function validSignature(file) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());

  const ascii = String.fromCharCode(...bytes);

  if (file.type === "image/jpeg") {
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  }

  if (file.type === "image/png") {
    return bytes[0] === 137 && ascii.slice(1, 4) === "PNG";
  }

  if (file.type === "image/webp") {
    return ascii.slice(0, 4) === "RIFF" && ascii.slice(8, 12) === "WEBP";
  }

  return (
    (file.type === "video/mp4" || file.type === "video/quicktime") &&
    ascii.slice(4, 8) === "ftyp"
  );
}

async function telegram(method, body, token) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(60000),
  });

  const data = await res.json();

  if (!res.ok || !data.ok) {
    throw new Error(data.description || "Telegram request failed");
  }

  return data.result;
}

function responseError(message, status, lang) {
  return Response.json(
    {
      ok: false,
      message: translations[lang].error,
      error: message,
    },
    { status },
  );
}

export async function POST(request) {
  let lang = "pl";

  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chat = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chat) {
      return responseError("Not configured", 503, lang);
    }

    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (origin && new URL(origin).host !== host) {
      return responseError("Forbidden", 403, lang);
    }

    const ip =
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    if (!limit(ip)) {
      return responseError("Rate limited", 429, lang);
    }

    const data = await request.formData();

    const requestedLang = data.get("lang");

    lang = ["pl", "de", "ru"].includes(requestedLang) ? requestedLang : "pl";

    const t = translations[lang];

    const name = data.get("name");
    const phone = data.get("phone");
    const message = data.get("message");
    const service = data.get("service");
    const files = data.getAll("files");

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 80 ||
      typeof phone !== "string" ||
      !/^\+?[\d\s()\-]{7,30}$/.test(phone) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000 ||
      typeof service !== "string" ||
      (!services.some((s) => s.id === service) && service !== "other") ||
      data.get("consent") !== "on" ||
      files.length > MAX_FILES ||
      files.some(
        (f) =>
          !(f instanceof File) ||
          !allowed.has(f.type) ||
          f.size === 0 ||
          f.size > MAX_FILE_SIZE,
      )
    ) {
      return responseError("Invalid data", 400, lang);
    }

    const signatures = await Promise.all(files.map(validSignature));

    if (signatures.some((valid) => !valid)) {
      return responseError("Invalid file content", 400, lang);
    }

    const reference = crypto.randomUUID().slice(0, 8);

    const serviceName =
      service === "other"
        ? t.other
        : services.find((s) => s.id === service)?.[lang] || service;

    const text = [
      t.title,
      "",
      `${t.number}: ${reference}`,
      `👤 ${t.name}: ${name.trim()}`,
      `📞 ${t.phone}: ${phone.trim()}`,
      `🔧 ${t.service}: ${serviceName}`,
      `💬 ${t.message}:`,
      message.trim(),
      `📎 ${t.files}: ${files.length}`,
    ].join("\n");

    const body = new FormData();

    body.set("chat_id", chat);
    body.set("text", text);

    await telegram("sendMessage", body, token);

    // Надсилання вкладень окремо.
    // Це дозволяє використовувати sendDocument
    // для файлів розміром до 50 MB.

    for (const file of files) {
      const media = new FormData();

      media.set("chat_id", chat);
      media.set("caption", `${t.attachment} — ${reference}: ${file.name}`);

      if (file.type.startsWith("image/") && file.size <= 10 * 1024 * 1024) {
        media.set("photo", file, file.name);
        await telegram("sendPhoto", media, token);
      } else if (file.type === "video/mp4") {
        media.set("video", file, file.name);
        await telegram("sendVideo", media, token);
      } else {
        media.set("document", file, file.name);
        await telegram("sendDocument", media, token);
      }
    }

    return Response.json({
      ok: true,
      message: t.success,
      reference,
    });
  } catch (error) {
    console.error("CONTACT API ERROR:", error);

    return Response.json(
      {
        ok: false,
        message: translations[lang].error,
        error: error.message,
      },
      { status: 502 },
    );
  }
}

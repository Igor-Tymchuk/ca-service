import { services } from "@/lib/content";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE = 1024 * 1024;
const MAX_FILES = 10;
const MAX_TOTAL_SIZE = 4 * 1024 * 1024;

const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

const translations = {
  pl: {
    title: "Nowe zgłoszenie ze strony CA SERWIS",
    number: "Zgłoszenie",
    name: "Imię i nazwisko",
    phone: "Telefon",
    service: "Usługa",
    message: "Wiadomość",
    files: "Załączone zdjęcia",
    attachment: "Zdjęcie",
    other: "Inna usługa",
    success: "Wiadomość została wysłana pomyślnie!",
    error: "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
    unavailable: "Formularz jest chwilowo niedostępny.",
  },
  de: {
    title: "Neue Anfrage von der CA SERWIS Website",
    number: "Anfrage",
    name: "Vor- und Nachname",
    phone: "Telefon",
    service: "Dienstleistung",
    message: "Nachricht",
    files: "Angehängte Fotos",
    attachment: "Foto",
    other: "Andere Leistung",
    success: "Nachricht erfolgreich gesendet!",
    error: "Nachricht konnte nicht gesendet werden. Bitte erneut versuchen.",
    unavailable: "Das Formular ist momentan nicht verfügbar.",
  },
  ru: {
    title: "Новая заявка с сайта CA SERWIS",
    number: "Заявка",
    name: "Имя и фамилия",
    phone: "Телефон",
    service: "Услуга",
    message: "Сообщение",
    files: "Прикреплённые фотографии",
    attachment: "Фотография",
    other: "Другая услуга",
    success: "Сообщение успешно отправлено!",
    error: "Не удалось отправить сообщение. Попробуйте ещё раз.",
    unavailable: "Форма временно недоступна.",
  },
};

function json(data, status = 200) {
  return Response.json(data, { status });
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getFileExtension(type) {
  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  return extensions[type] || "jpg";
}

async function isValidImage(file) {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (file.type === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (file.type === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    );
  }

  if (file.type === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

async function telegramRequest(method, formData) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      body: formData,
      cache: "no-store",
    },
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {
    console.error("TELEGRAM API ERROR:", result);
    throw new Error(result.description || "Telegram request failed");
  }

  return result;
}

async function sendTelegramMessage(chatId, text) {
  const data = new FormData();

  data.set("chat_id", chatId);
  data.set("text", text);
  data.set("parse_mode", "HTML");

  return telegramRequest("sendMessage", data);
}

async function sendTelegramPhoto(chatId, file, index, caption) {
  const data = new FormData();

  data.set("chat_id", chatId);
  data.set("photo", file, `photo-${index}.${getFileExtension(file.type)}`);
  data.set("caption", caption);

  return telegramRequest("sendPhoto", data);
}

export async function POST(request) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      console.error("Telegram environment variables are missing");

      return json(
        {
          ok: false,
          message: "Server configuration error.",
        },
        500,
      );
    }

    const formData = await request.formData();

    const langValue = formData.get("lang");
    const lang = ["pl", "de", "ru"].includes(langValue) ? langValue : "pl";

    const t = translations[lang];

    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const service = String(formData.get("service") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const consent = formData.get("consent");

    if (!name || !phone || !service || !message || !consent) {
      return json({ ok: false, message: t.error }, 400);
    }

    if (name.length > 80 || phone.length > 30 || message.length > 2000) {
      return json({ ok: false, message: t.error }, 400);
    }

    const serviceItem = services.find((item) => item.id === service);

    if (service !== "other" && !serviceItem) {
      return json({ ok: false, message: t.error }, 400);
    }

    const serviceName =
      service === "other"
        ? t.other
        : serviceItem?.[lang] || serviceItem?.pl || service;

    const files = formData
      .getAll("files")
      .filter(
        (item) =>
          item && typeof item.arrayBuffer === "function" && item.size > 0,
      );

    if (files.length > MAX_FILES) {
      return json({ ok: false, message: t.error }, 400);
    }

    let totalSize = 0;

    for (const file of files) {
      if (!allowed.has(file.type)) {
        return json({ ok: false, message: t.error }, 400);
      }

      if (file.size > MAX_FILE_SIZE) {
        return json({ ok: false, message: t.error }, 400);
      }

      totalSize += file.size;

      if (totalSize > MAX_TOTAL_SIZE) {
        return json({ ok: false, message: t.error }, 400);
      }

      const valid = await isValidImage(file);

      if (!valid) {
        return json({ ok: false, message: t.error }, 400);
      }
    }

    const text = [
      `🔴<b>${escapeHtml(t.title)}</b>`,
      "",
      `<b>${escapeHtml(t.name)}:</b> ${escapeHtml(name)}`,
      `<b>${escapeHtml(t.phone)}:</b> ${escapeHtml(phone)}`,
      `<b>${escapeHtml(t.service)}:</b> ${escapeHtml(serviceName)}`,
      "",
      `<b>${escapeHtml(t.message)}:</b>`,
      escapeHtml(message),
      "",
      `<b>${escapeHtml(t.files)}:</b> ${files.length}`,
    ].join("\n");

    await sendTelegramMessage(chatId, text);

    for (let i = 0; i < files.length; i++) {
      await sendTelegramPhoto(
        chatId,
        files[i],
        i + 1,
        `${t.attachment} ${i + 1}`,
      );
    }

    return json({
      ok: true,
      message: t.success,
    });
  } catch (error) {
    console.error("CONTACT API ERROR:", error);

    return json(
      {
        ok: false,
        message: "Internal server error.",
      },
      500,
    );
  }
}

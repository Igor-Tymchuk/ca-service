import { services } from "@/lib/content";

export const runtime = "nodejs";
const MAX_BYTES = 4 * 1024 * 1024;
const allowed = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
]);
const attempts = new Map();
function limit(ip) {
  const now = Date.now();
  for (const [key, value] of attempts)
    if (value.until < now) attempts.delete(key);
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
  if (file.type === "image/jpeg")
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (file.type === "image/png")
    return bytes[0] === 137 && ascii.slice(1, 4) === "PNG";
  if (file.type === "image/webp")
    return ascii.slice(0, 4) === "RIFF" && ascii.slice(8, 12) === "WEBP";
  return (
    (file.type === "video/mp4" || file.type === "video/quicktime") &&
    ascii.slice(4, 8) === "ftyp"
  );
}
async function telegram(method, body, token) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error("Telegram request failed");
  return data.result;
}
export async function POST(request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat)
    return Response.json({ error: "Service not configured" }, { status: 503 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BYTES + 100000)
    return Response.json({ error: "Too large" }, { status: 413 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && new URL(origin).host !== host)
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const ip =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (!limit(ip))
    return Response.json({ error: "Rate limited" }, { status: 429 });
  try {
    const data = await request.formData();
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
      files.length > 10 ||
      files.some(
        (f) => !(f instanceof File) || !allowed.has(f.type) || f.size === 0,
      ) ||
      files.reduce((a, f) => a + f.size, 0) > MAX_BYTES
    )
      return Response.json({ error: "Invalid data" }, { status: 400 });
    if ((await Promise.all(files.map(validSignature))).some((valid) => !valid))
      return Response.json({ error: "Invalid file content" }, { status: 400 });
    const reference = crypto.randomUUID().slice(0, 8);
    const serviceName =
      services.find((s) => s.id === service)?.pl || "Inna usługa";
    const text = `🔴 NOWE ZAPYTANIE — CA SERWIS\n\nNumer: ${reference}\n👤 Imię: ${name.trim()}\n📞 Telefon: ${phone.trim()}\n🔧 Usługa: ${serviceName}\n💬 Wiadomość:\n${message.trim()}\n📎 Załączniki: ${files.length}`;
    const body = new FormData();
    body.set("chat_id", chat);
    body.set("text", text);
    await telegram("sendMessage", body, token);
    if (files.length === 1) {
      const media = new FormData();
      media.set("chat_id", chat);
      media.set("caption", `Zapytanie ${reference}`);
      const video = files[0].type.startsWith("video/");
      media.set(video ? "video" : "photo", files[0]);
      await telegram(video ? "sendVideo" : "sendPhoto", media, token);
    }
    if (files.length > 1) {
      const media = new FormData();
      media.set("chat_id", chat);
      media.set(
        "media",
        JSON.stringify(
          files.map((f, i) => ({
            type: f.type.startsWith("video/") ? "video" : "photo",
            media: `attach://file${i}`,
            ...(i === 0 ? { caption: `Zapytanie ${reference}` } : {}),
          })),
        ),
      );
      files.forEach((f, i) => media.set(`file${i}`, f));
      await telegram("sendMediaGroup", media, token);
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Delivery failed" }, { status: 502 });
  }
}

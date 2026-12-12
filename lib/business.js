export const hours = { open: 8, close: 18, timeZone: "Europe/Warsaw" };

export const businessCopy = {
  pl: {
    heroLine: ["Naprawy powypadkowe", "OC / AC", "Blacharstwo", "Lakiernictwo"],
    hoursTitle: "Godziny otwarcia",
    weekdays: "Poniedziałek – Sobota",
    sunday: "Niedziela",
    closedDay: "Zamknięte",
    openNow: "Otwarte teraz",
    closedNow: "Teraz zamknięte",
    closes: "Zamykamy o 18:00",
    opensToday: "Otwieramy o 08:00",
    opensTomorrow: "Otwieramy jutro o 08:00",
    opensMonday: "Otwieramy w poniedziałek o 08:00",
    label: "Naprawy z OC i AC",
    heading: "Twój samochód po szkodzie? Pomożemy Ci z naprawą.",
    text: "Wykonujemy naprawy samochodów w ramach szkód komunikacyjnych z OC i AC. Skontaktuj się z nami i zapytaj o szczegóły naprawy.",
    features: ["Naprawy z OC", "Naprawy z AC", "Naprawy powypadkowe"],
    cta: "Zapytaj o naprawę z OC / AC",
  },
  de: {
    heroLine: ["Unfallreparaturen", "OC / AC", "Karosserie", "Lackierung"],
    hoursTitle: "Öffnungszeiten",
    weekdays: "Montag – Samstag",
    sunday: "Sonntag",
    closedDay: "Geschlossen",
    openNow: "Jetzt geöffnet",
    closedNow: "Jetzt geschlossen",
    closes: "Schließt um 18:00",
    opensToday: "Öffnet um 08:00",
    opensTomorrow: "Öffnet morgen um 08:00",
    opensMonday: "Öffnet am Montag um 08:00",
    label: "Reparaturen über OC und AC",
    heading: "Ihr Auto ist beschädigt? Wir helfen Ihnen bei der Reparatur.",
    text: "Wir reparieren Fahrzeuge bei Kfz-Schäden über die Haftpflichtversicherung (OC) und die Kaskoversicherung (AC). Kontaktieren Sie uns und fragen Sie nach den Details.",
    features: [
      "Reparaturen über OC (Haftpflicht)",
      "Reparaturen über AC (Kasko)",
      "Unfallreparaturen",
    ],
    cta: "Reparatur über OC / AC anfragen",
  },
  ru: {
    heroLine: ["Ремонт после ДТП", "OC / AC", "Кузовной ремонт", "Покраска"],
    hoursTitle: "Часы работы",
    weekdays: "Понедельник – суббота",
    sunday: "Воскресенье",
    closedDay: "Закрыто",
    openNow: "Сейчас открыто",
    closedNow: "Сейчас закрыто",
    closes: "Закрываемся в 18:00",
    opensToday: "Откроемся в 08:00",
    opensTomorrow: "Откроемся завтра в 08:00",
    opensMonday: "Откроемся в понедельник в 08:00",
    label: "Ремонт по OC и AC",
    heading: "Автомобиль повреждён? Поможем с ремонтом.",
    text: "Выполняем ремонт автомобилей по страховым случаям OC (гражданская ответственность) и AC (автокаско). Свяжитесь с нами и уточните детали ремонта.",
    features: ["Ремонт по OC", "Ремонт по AC", "Ремонт после ДТП"],
    cta: "Узнать о ремонте по OC / AC",
  },
};

// Status is based on Polish local time, whatever the visitor's time zone is.
export function getStatus(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: hours.timeZone,
      weekday: "short",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const day = parts.weekday;
  const hour = Number(parts.hour);
  const workday = day !== "Sun";

  if (workday && hour >= hours.open && hour < hours.close)
    return { open: true, next: "closes" };
  if (workday && hour < hours.open) return { open: false, next: "opensToday" };
  if (day === "Sat") return { open: false, next: "opensMonday" };
  return { open: false, next: "opensTomorrow" };
}

// Paste your links here. A tile stays hidden while its link is empty.
export const social = {
  facebook:
    "https://www.facebook.com/search/top?q=ca%20serwis%20blacharsko%20lakierniczy&locale=pl_PL",
  whatsapp: "https://wa.me/48780528471",
};

// Adds the site language to a Google Maps link.
export function withLang(url, lang) {
  try {
    const result = new URL(url);
    result.searchParams.set("hl", lang);
    return result.toString();
  } catch {
    return url;
  }
}

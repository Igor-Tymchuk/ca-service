import { contact } from "@/lib/content";
export default function Privacy() {
  return (
    <main className="wrap privacy">
      <a href="/">← CA SERWIS</a>
      <h1>Polityka prywatności</h1>
      <p>
        Dane przesłane przez formularz, w tym imię, numer telefonu, treść
        wiadomości i załączniki, są wykorzystywane wyłącznie w celu obsługi
        zapytania. Wiadomość jest przekazywana do CA SERWIS za pośrednictwem
        Telegrama.
      </p>
      <p>
        Aby uzyskać informacje o przetwarzaniu danych lub zgłosić żądanie ich
        usunięcia, skontaktuj się z CA SERWIS:{" "}
        <a href={contact.phoneHref}>{contact.phone}</a>, {contact.address}.
      </p>
    </main>
  );
}

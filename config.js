// Einstellungen der Webseite. Nur diese Datei musst du anpassen.
window.RK_CONFIG = {
  // Bezahl-Links je Stufe (z. B. Stripe Payment Links). Leer = Knopf zeigt "Bezahlung kommt bald".
  pay: { start: '', plus: '', pro: '' },
  // Freischalt-Codes: SHA-256 des Codes -> Stufe. Neue Codes: python web/codes.py plus 5
  // Die Zeilen, die das Skript ausgibt, hier einfuegen.
  codes: {
    'faede5b4c26012c8668ba5bdfc7e11d4dcd76414308eaca07f614f7ac957c9c5': 'start',
    '57eb79e6e0e13f8b797a7b5f3b5800a5ad023de91cb81653189e76bc3165707f': 'plus',
    '3a1a1a39e612b467ea8ee72f311e2aa469197d4c5cc80dc61e19533f19694218': 'pro',
  },
  // Wohin Kaeufer schreiben sollen (wird bei "Bezahlung kommt bald" angezeigt). Leer = nicht anzeigen.
  kontakt: ''
};

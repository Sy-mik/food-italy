/** Zarabianie (B-082, docs/PLAN-ZARABIANIE.md): link partnerski GetYourGuide przy „Where to eat it” i przycisk darowizn
 *  w panelu startowym. Oba pola uzupełnia właściciel po założeniu konta. Puste pole = element się nie renderuje,
 *  więc wyczyszczenie obu pól wyłącza całość. Bez skryptów partnera, pikseli i analityki: to zwykłe linki. */
export const MONETIZE: { gygPartnerId: string; donateUrl: string } = {
  /** Identyfikator partnera GetYourGuide (`partner_id` z panelu partnera). */
  gygPartnerId: '',
  /** Pełny adres strony darowizn (https://…), np. profil w serwisie do wsparcia twórców. */
  donateUrl: '',
};

const GYG_SEARCH = 'https://www.getyourguide.com/s/';

/** Wyszukiwanie wycieczek kulinarnych dla miasta albo regionu; null, gdy brak identyfikatora partnera.
 *  „Italy” w każdym zapytaniu (B-132): angielskie nazwy miast są dwuznaczne (Syracuse, Rome, Florence, Naples, Venice,
 *  Milan to też miasta w USA), a stała końcówka nie wymaga listy dwuznacznych nazw do pilnowania. */
export function gygHref(where: string): string | null {
  const id = MONETIZE.gygPartnerId.trim();
  if (!id) return null;
  return `${GYG_SEARCH}?q=${encodeURIComponent(`${where} Italy food tour`)}&partner_id=${encodeURIComponent(id)}`;
}

/** Czy linki partnerskie są włączone (do notki w stopce panelu startowego). */
export const affiliateOn = (): boolean => !!MONETIZE.gygPartnerId.trim();

/** Adres darowizn; null, gdy pusty albo nie zaczyna się od https:// (np. `javascript:` nie trafi do href). */
export function donateHref(): string | null {
  const u = MONETIZE.donateUrl.trim();
  return /^https:\/\//i.test(u) ? u : null;
}

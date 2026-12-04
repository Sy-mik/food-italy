// Posty za pieniążki: plansze dodatkowe, odblokowywane w aplikacji (docs/PLAN-ROZWOJU.md, sekcja 11).
// Id posta to id objaśnienia (src/explainers/ids.ts). Czysty plik danych: czyta go też scripts/check-data.ts,
// który pilnuje, żeby klucze ceny były kategoriami, a cena dała się zapłacić daniami z bazy.
// Zasada: najwyżej 2 pieniążki pizza (3 dania na mapie) i najwyżej 1 antipasto albo pane na post.
import type { Category } from './categories';

export interface Post { id: string; cost: Partial<Record<Category, number>> }

export const POSTS: Post[] = [
  { id: 'strange-pizzas', cost: { pizza: 2, formaggio: 1, street: 1 } },
];

export const postById = (id: string) => POSTS.find((p) => p.id === id);

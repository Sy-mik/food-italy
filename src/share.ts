/** „Share” na karcie dania, regionu i miejsca, na telefonie też w pasku pod planszą regionu (B-262). Wysyłamy adres statycznej strony (dish/<id>/, region/<nazwa>/, place/<miasto>/<miejsce>/, docs/STRONY.md),
 *  nie adres z „#”: część po „#” nie trafia na serwer, więc komunikator nie pokazałby podglądu.
 *  To zwykły link: z klawiszem otwiera kartę, a bez schowka (np. http w sieci lokalnej) po prostu prowadzi na stronę. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** `path` bez początkowego „/”, np. `dish/carbonara/`; `title`: nazwa dania albo regionu */
export const shareHtml = (path: string, title: string) =>
  `<a class="mark-btn share-btn" data-share="${esc(title)}" href="${import.meta.env.BASE_URL}${path}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 10V1.5M4.8 4.5 8 1.3l3.2 3.2M4.5 7H2.8v7.5h10.4V7h-1.7"/></svg><span role="status">Share</span></a>`;

export function wireShare(root: HTMLElement) {
  root.querySelectorAll<HTMLAnchorElement>('a[data-share]').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    // systemowe okno tylko na ekranie dotykowym; komputer kopiuje link, choć Safari i Chrome też mają navigator.share
    const system = !!navigator.share && matchMedia('(pointer: coarse)').matches;
    if (!system && !navigator.clipboard) return;
    e.preventDefault();
    void (system ? navigator.share({ title: `${a.dataset.share} · Flavours of Italy`, url: a.href }) : copy(a)).catch((err: Error) => {
      // AbortError: użytkownik zamknął okno udostępniania
      if (err.name !== 'AbortError') location.href = a.href;
    });
  }));
}

async function copy(a: HTMLAnchorElement) {
  await navigator.clipboard.writeText(a.href);
  const label = a.querySelector('span')!;
  label.textContent = 'Link copied';
  setTimeout(() => (label.textContent = 'Share'), 2000);
}

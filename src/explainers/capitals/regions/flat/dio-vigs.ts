// Winiety dioramy osobno od map regionów: domyślne w regionach z oprawą (DECOR w demo-flags.ts), z ?dio=off się nie wczytują.
import type { FlatRegion } from './region';

const LOAD: Record<string, () => Promise<{ VIG_DIO: Record<string, string> }>> = {
  '01': () => import('./piemonte-dio'), '03': () => import('./lombardia-dio'), '05': () => import('./veneto-dio'), '09': () => import('./toscana-dio'), '12': () => import('./lazio-dio'),
  '15': () => import('./campania-dio'), '19': () => import('./sicilia-dio'), '20': () => import('./art-dio'),
};
/** region z winietami dioramy w `dio.vig`; region bez dioramy wraca bez zmian */
export async function withDio(R: FlatRegion): Promise<FlatRegion> {
  const m = await LOAD[R.code]?.();
  return m ? { ...R, dio: { ...R.dio, vig: m.VIG_DIO } } : R;
}

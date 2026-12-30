import type { Coordenada } from '../types/transporte';

const METROS_POR_GRAU = 111_320;

/** Distância aproximada em linha reta, boa o bastante dentro de uma cidade. */
export function distanciaEmMetros(a: Coordenada, b: Coordenada) {
  const norteSul = (a.latitude - b.latitude) * METROS_POR_GRAU;
  const lesteOeste =
    (a.longitude - b.longitude) * METROS_POR_GRAU * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(norteSul, lesteOeste);
}

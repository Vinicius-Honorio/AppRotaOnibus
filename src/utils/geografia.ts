import type { LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import type { Coordenada } from '../types/transporte';

/** Evita aproximar demais quando os pontos estão quase juntos. */
const ABERTURA_MINIMA_GRAUS = 0.005;

/** O MapLibre usa a longitude antes da latitude. */
export function paraLngLat({ latitude, longitude }: Coordenada): LngLat {
  return [longitude, latitude];
}

/** Menor área que contém todos os pontos, na ordem oeste, sul, leste e norte. */
export function limitesDosPontos(pontos: Coordenada[]): LngLatBounds {
  const latitudes = pontos.map(({ latitude }) => latitude);
  const longitudes = pontos.map(({ longitude }) => longitude);
  const [sul, norte] = comAberturaMinima(Math.min(...latitudes), Math.max(...latitudes));
  const [oeste, leste] = comAberturaMinima(Math.min(...longitudes), Math.max(...longitudes));

  return [oeste, sul, leste, norte];
}

function comAberturaMinima(menor: number, maior: number) {
  const folga = Math.max(0, ABERTURA_MINIMA_GRAUS - (maior - menor)) / 2;
  return [menor - folga, maior + folga];
}

import type { Coordenada, Parada, Trajeto } from '../types/transporte';
import { paraLngLat } from './geografia';

/** Trajeto, paradas e posição da pessoa em GeoJSON. O `tipo` diz qual camada desenha cada um. */
export function desenhoDaRota(
  trajeto: Trajeto,
  destacada: Parada | undefined,
  minhaPosicao: Coordenada | null,
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [
    {
      type: 'Feature',
      properties: { tipo: 'trajeto' },
      geometry: { type: 'LineString', coordinates: trajeto.pontos.map(paraLngLat) },
    },
    ...trajeto.paradas.map((parada): GeoJSON.Feature => ({
      type: 'Feature',
      properties: {
        tipo: 'parada',
        id: parada.id,
        nome: parada.nome,
        destacada: parada === destacada,
      },
      geometry: { type: 'Point', coordinates: paraLngLat(parada) },
    })),
  ];

  if (minhaPosicao) {
    features.push({
      type: 'Feature',
      properties: { tipo: 'minha-posicao' },
      geometry: { type: 'Point', coordinates: paraLngLat(minhaPosicao) },
    });
  }

  return { type: 'FeatureCollection', features };
}

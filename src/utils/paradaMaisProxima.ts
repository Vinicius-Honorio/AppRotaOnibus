import type { Coordenada, Parada } from '../types/transporte';
import { distanciaEmMetros } from './distancia';

/** Encontra a parada mais perto da posição, em linha reta. */
export function paradaMaisProxima(paradas: Parada[], posicao: Coordenada) {
  let maisProxima: { parada: Parada; distancia: number } | null = null;

  for (const parada of paradas) {
    const distancia = distanciaEmMetros(posicao, parada);
    if (!maisProxima || distancia < maisProxima.distancia) maisProxima = { parada, distancia };
  }

  return maisProxima;
}

import { useEffect, useRef, useState } from 'react';

import type { Coordenada } from '../types/transporte';
import { distanciaEmMetros } from './distancia';

/** Acima disso não é um trecho percorrido: a gravação recomeçou ou o sinal voltou. */
const DISTANCIA_MAXIMA_ANIMADA_METROS = 1000;
/** Na velocidade de um ônibus, dez passos por segundo já parecem um movimento contínuo. */
const INTERVALO_PASSO_MS = 100;

/** Posição que desliza até o destino sempre que ele muda. */
export function usePosicaoAnimada({ latitude, longitude }: Coordenada, duracaoMs: number) {
  const [posicao, setPosicao] = useState<Coordenada>({ latitude, longitude });
  const ultima = useRef(posicao);

  useEffect(() => {
    const origem = ultima.current;
    const distancia = distanciaEmMetros(origem, { latitude, longitude });
    if (distancia === 0) return;

    const pula = distancia > DISTANCIA_MAXIMA_ANIMADA_METROS;
    const inicio = Date.now();

    const intervalo = setInterval(() => {
      const fracao = pula ? 1 : Math.min(1, (Date.now() - inicio) / duracaoMs);
      const chegou = fracao === 1;
      ultima.current = chegou
        ? { latitude, longitude }
        : {
            latitude: origem.latitude + (latitude - origem.latitude) * fracao,
            longitude: origem.longitude + (longitude - origem.longitude) * fracao,
          };
      setPosicao(ultima.current);
      if (chegou) clearInterval(intervalo);
    }, INTERVALO_PASSO_MS);

    return () => clearInterval(intervalo);
  }, [latitude, longitude, duracaoMs]);

  return posicao;
}

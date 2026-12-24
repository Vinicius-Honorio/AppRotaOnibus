import dadosGravacao from '../data/gravacao-brt.json';
import type { Onibus, Sentido } from '../types/transporte';

type PosicaoGravada = {
  /** Segundos desde o início da gravação. */
  t: number;
  sentido: Sentido;
  lat: number;
  lon: number;
  vel: number;
  dir: number | null;
};

type Gravacao = {
  duracaoSegundos: number;
  onibus: { id: string; linhaId: string; posicoes: PosicaoGravada[] }[];
};

const gravacao = dadosGravacao as Gravacao;

/** Um ônibus sem posição nova por mais tempo que isso deixa de aparecer. */
const LIMITE_SEM_SINAL_SEGUNDOS = 180;

/**
 * Devolve onde estão os ônibus da linha agora.
 *
 * É uma simulação: repete em ciclo uma gravação de posições reais. Quando houver
 * back-end, só o conteúdo desta função muda.
 */
export async function buscarOnibusDaLinha(
  linhaId: string,
  agora: number = Date.now(),
): Promise<Onibus[]> {
  const instante = (agora / 1000) % gravacao.duracaoSegundos;

  return gravacao.onibus
    .filter((onibus) => onibus.linhaId === linhaId)
    .flatMap((onibus) => {
      const posicao = onibus.posicoes.findLast(({ t }) => t <= instante);
      if (!posicao || instante - posicao.t > LIMITE_SEM_SINAL_SEGUNDOS) {
        return [];
      }

      return {
        id: onibus.id,
        linhaId,
        sentido: posicao.sentido,
        latitude: posicao.lat,
        longitude: posicao.lon,
        velocidadeKmH: posicao.vel,
        direcaoGraus: posicao.dir,
        atualizadoEm: agora - Math.round((instante - posicao.t) * 1000),
      };
    });
}

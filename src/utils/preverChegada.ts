import type { Coordenada, LinhaDetalhada, Onibus, Parada, Trajeto } from '../types/transporte';
import { distanciaEmMetros } from './distancia';

/** Quantos metros do trajeto já ficaram para trás no ponto dele mais perto da posição. */
function metrosPercorridos(pontos: Coordenada[], posicao: Coordenada) {
  let percorridos = 0;
  let menorAfastamento = Infinity;
  let resultado = 0;

  for (let i = 1; i < pontos.length; i++) {
    const inicio = pontos[i - 1];
    const fim = pontos[i];
    const comprimento = distanciaEmMetros(inicio, fim);

    // Em um trecho tão curto a Terra é plana: basta projetar a posição sobre a reta.
    const escala = Math.cos((inicio.latitude * Math.PI) / 180);
    const dx = (fim.longitude - inicio.longitude) * escala;
    const dy = fim.latitude - inicio.latitude;
    const px = (posicao.longitude - inicio.longitude) * escala;
    const py = posicao.latitude - inicio.latitude;
    const tamanho = dx * dx + dy * dy;
    const fracao = tamanho === 0 ? 0 : Math.min(1, Math.max(0, (px * dx + py * dy) / tamanho));

    const afastamento = distanciaEmMetros(posicao, {
      latitude: inicio.latitude + dy * fracao,
      longitude: inicio.longitude + (fim.longitude - inicio.longitude) * fracao,
    });
    if (afastamento < menorAfastamento) {
      menorAfastamento = afastamento;
      resultado = percorridos + comprimento * fracao;
    }
    percorridos += comprimento;
  }

  return resultado;
}

/**
 * Estima em quantos minutos o próximo ônibus chega à parada, ou nulo se nenhum
 * ônibus do mesmo sentido ainda vai passar por ela.
 */
export function preverChegada(
  { velocidadeMediaKmH }: Pick<LinhaDetalhada, 'velocidadeMediaKmH'>,
  trajeto: Trajeto,
  parada: Parada,
  onibus: Onibus[],
  agora: number,
) {
  const metrosDaParada = metrosPercorridos(trajeto.pontos, parada);
  let menorEspera: number | null = null;

  for (const item of onibus) {
    if (item.sentido !== trajeto.sentido) continue;
    const faltam = metrosDaParada - metrosPercorridos(trajeto.pontos, item);
    if (faltam < 0) continue;

    // O ônibus continuou andando desde que informou a posição.
    const minutosDesdeAPosicao = (agora - item.atualizadoEm) / 60_000;
    const minutos = (faltam / 1000 / velocidadeMediaKmH) * 60 - minutosDesdeAPosicao;
    const espera = Math.max(0, minutos);
    if (menorEspera === null || espera < menorEspera) menorEspera = espera;
  }

  return menorEspera;
}

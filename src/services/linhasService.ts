import dadosLinhas from '../data/linhas.json';
import type { Linha, LinhaDetalhada } from '../types/transporte';

const linhas = dadosLinhas as LinhaDetalhada[];

export async function listarLinhas(): Promise<Linha[]> {
  return linhas.map(({ trajetos, velocidadeMediaKmH, ...linha }) => linha);
}

export async function buscarLinha(linhaId: string): Promise<LinhaDetalhada | null> {
  return linhas.find((linha) => linha.id === linhaId) ?? null;
}

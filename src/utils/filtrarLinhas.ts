import type { Linha } from '../types/transporte';

/** Deixa o texto em minúsculas e sem acentos, para comparar o que a pessoa digitou. */
function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Mantém as linhas em que cada palavra da busca aparece no número ou no nome. */
export function filtrarLinhas<T extends Pick<Linha, 'numero' | 'nome'>>(
  linhas: T[],
  busca: string,
): T[] {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);

  return linhas.filter((linha) => {
    const texto = normalizar(`${linha.numero} ${linha.nome}`);
    return palavras.every((palavra) => texto.includes(palavra));
  });
}

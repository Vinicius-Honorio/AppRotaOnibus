/** Cores com contraste suficiente para ler na rua, com sol na tela. */
export const CORES = {
  principal: '#12324a',
  destaque: '#ffc93c',
  fundo: '#fff',
  fundoSuave: '#e8eef2',
  texto: '#12324a',
  textoSuave: '#4a5b68',
  textoSobrePrincipal: '#fff',
  aviso: '#4a3500',
  fundoAviso: '#ffe9ad',
  favorita: '#b26a00',
} as const;

export const TEXTO = {
  pequeno: 14,
  normal: 18,
  titulo: 24,
  /** Para a informação principal da tela, como os minutos até o ônibus. */
  gigante: 40,
} as const;

/** Altura e largura mínimas do que se toca. */
export const TOQUE_MINIMO = 56;

export const CANTO = 16;

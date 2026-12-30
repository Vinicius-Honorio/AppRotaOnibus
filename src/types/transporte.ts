export type Coordenada = {
  latitude: number;
  longitude: number;
};

export type Sentido = 'ida' | 'volta';

export type Parada = Coordenada & {
  id: string;
  nome: string;
};

export type Trajeto = {
  sentido: Sentido;
  destino: string;
  pontos: Coordenada[];
  paradas: Parada[];
};

export type Linha = {
  id: string;
  numero: string;
  nome: string;
  tipo: string;
  cor: string;
  corTexto: string;
};

export type LinhaDetalhada = Linha & {
  /** Já conta o tempo parado em estações e semáforos. */
  velocidadeMediaKmH: number;
  trajetos: Trajeto[];
};

export type Onibus = Coordenada & {
  id: string;
  linhaId: string;
  sentido: Sentido;
  velocidadeKmH: number;
  /** 0 aponta para o norte, 90 para o leste. Nulo quando o ônibus não informa. */
  direcaoGraus: number | null;
  /** Momento da última posição recebida, em milissegundos. */
  atualizadoEm: number;
};

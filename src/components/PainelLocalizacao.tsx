import type { Parada } from '../types/transporte';
import { formatarDistancia } from '../utils/formatarDistancia';
import type { SituacaoLocalizacao } from '../utils/useMinhaLocalizacao';
import { Painel, type Previsao } from './Painel';

const TEXTOS: Record<
  Exclude<SituacaoLocalizacao, 'ligada'>,
  { texto: string; botao: string | null }
> = {
  desligada: {
    texto: 'Toque em uma parada para ver a previsão ou descubra a mais próxima.',
    botao: 'Usar localização',
  },
  procurando: { texto: 'Procurando sua localização…', botao: null },
  negada: { texto: 'Sem permissão para usar sua localização.', botao: 'Permitir' },
  bloqueada: {
    texto: 'Permita a localização nas configurações do aparelho.',
    botao: 'Configurações',
  },
  indisponivel: {
    texto: 'Localização indisponível. Confira se ela está ligada no aparelho.',
    botao: 'Tentar de novo',
  },
};

type Props = {
  situacao: SituacaoLocalizacao;
  maisProxima: { parada: Parada; distancia: number } | null;
  /** Previsão de chegada na parada mais próxima. */
  previsao: Previsao | null;
  aoAtivar: () => void;
  aoVerNoMapa: () => void;
};

/** Mostra a parada mais próxima ou o que falta para descobri-la. */
export function PainelLocalizacao({
  situacao,
  maisProxima,
  previsao,
  aoAtivar,
  aoVerNoMapa,
}: Props) {
  if (situacao !== 'ligada') {
    const { texto, botao } = TEXTOS[situacao];
    return (
      <Painel
        icone="localizacao"
        titulo={texto}
        descricao={texto}
        botao={botao ? { icone: 'localizacao', texto: botao, aoTocar: aoAtivar } : undefined}
      />
    );
  }

  if (!maisProxima) return null;

  const { nome } = maisProxima.parada;
  const distancia = formatarDistancia(maisProxima.distancia);
  return (
    <Painel
      icone="parada"
      titulo={nome}
      detalhes={[{ icone: 'localizacao', texto: distancia }]}
      previsao={previsao}
      descricao={[
        `Parada mais próxima: ${nome}`,
        `${distancia} em linha reta`,
        ...(previsao ? [previsao.completo] : []),
      ].join('. ')}
      botao={{
        icone: 'mapa',
        texto: 'Mapa',
        descricao: 'Ver no mapa',
        aoTocar: aoVerNoMapa,
      }}
    />
  );
}

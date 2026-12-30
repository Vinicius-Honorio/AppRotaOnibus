import type { Parada } from '../types/transporte';
import { formatarDistancia } from '../utils/formatarDistancia';
import type { SituacaoLocalizacao } from '../utils/useMinhaLocalizacao';
import { Painel } from './Painel';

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
  previsao: string | null;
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
      <Painel detalhes={[texto]} botao={botao ? { texto: botao, aoTocar: aoAtivar } : undefined} />
    );
  }

  if (!maisProxima) return null;

  const distancia = `${formatarDistancia(maisProxima.distancia)} em linha reta`;
  return (
    <Painel
      rotulo="Parada mais próxima"
      titulo={maisProxima.parada.nome}
      detalhes={previsao ? [distancia, previsao] : [distancia]}
      botao={{ texto: 'Ver no mapa', aoTocar: aoVerNoMapa }}
    />
  );
}

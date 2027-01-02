import type { Parada } from '../types/transporte';
import { formatarDistancia } from '../utils/formatarDistancia';
import type { SituacaoLocalizacao } from '../utils/useMinhaLocalizacao';
import type { NomeIcone } from './Icone';
import { Painel, type Previsao } from './Painel';

const AVISOS: Record<
  Exclude<SituacaoLocalizacao, 'ligada'>,
  {
    icone: NomeIcone;
    titulo: string;
    /** Frase para o leitor de tela. */
    completo: string;
    botao?: { icone: NomeIcone; texto: string };
  }
> = {
  desligada: {
    icone: 'parada',
    titulo: 'Toque em uma parada',
    completo: 'Toque em uma parada para ver a previsão ou descubra a mais próxima.',
    botao: { icone: 'localizacao', texto: 'Perto de mim' },
  },
  procurando: {
    icone: 'localizacao',
    titulo: 'Procurando…',
    completo: 'Procurando sua localização…',
  },
  negada: {
    icone: 'localizacao',
    titulo: 'Sem permissão',
    completo: 'Sem permissão para usar sua localização.',
    botao: { icone: 'certo', texto: 'Permitir' },
  },
  bloqueada: {
    icone: 'localizacao',
    titulo: 'Permita a localização',
    completo: 'Permita a localização nas configurações do aparelho.',
    botao: { icone: 'configuracoes', texto: 'Configurações' },
  },
  indisponivel: {
    icone: 'alerta',
    titulo: 'Ligue a localização',
    completo: 'Localização indisponível. Confira se ela está ligada no aparelho.',
    botao: { icone: 'tentar', texto: 'Tentar de novo' },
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
    const { icone, titulo, completo, botao } = AVISOS[situacao];
    return (
      <Painel
        icone={icone}
        titulo={titulo}
        descricao={completo}
        botao={botao && { ...botao, aoTocar: aoAtivar }}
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

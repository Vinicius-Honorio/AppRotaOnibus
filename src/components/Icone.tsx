import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { CORES } from '../utils/tema';

export type NomeIcone =
  | 'ajuda'
  | 'alerta'
  | 'avancar'
  | 'buscar'
  | 'certo'
  | 'configuracoes'
  | 'estrela'
  | 'estrela-marcada'
  | 'fechar'
  | 'localizacao'
  | 'mapa'
  | 'onibus'
  | 'parada'
  | 'relogio'
  | 'sem-internet'
  | 'tentar'
  | 'voltar';

const ESTRELA = 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9L7.5 14 3 9.6l6.2-.9z';

/** Desenhos em uma área de 24 x 24, só com contorno, a não ser onde há `fill`. */
const DESENHOS: Record<NomeIcone, (cor: string) => ReactNode> = {
  ajuda: (cor) => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M9.2 9.5a2.8 2.8 0 1 1 4.2 2.4c-.9.5-1.4 1-1.4 2" />
      <Circle cx={12} cy={17} r={0.6} fill={cor} />
    </>
  ),
  alerta: (cor) => (
    <>
      <Path d="M12 4L2.8 20h18.4z" />
      <Path d="M12 10v4.5" />
      <Circle cx={12} cy={17.2} r={0.6} fill={cor} />
    </>
  ),
  avancar: () => <Path d="M5 12h14M13 6l6 6-6 6" />,
  buscar: () => (
    <>
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Path d="M15.5 15.5L21 21" />
    </>
  ),
  certo: () => <Path d="M4 12.5l5.5 5.5L20 7" />,
  configuracoes: () => (
    <>
      <Path d="M3 7h8M17 7h4M3 17h4M13 17h8" />
      <Circle cx={14} cy={7} r={3} />
      <Circle cx={10} cy={17} r={3} />
    </>
  ),
  estrela: () => <Path d={ESTRELA} />,
  'estrela-marcada': (cor) => <Path d={ESTRELA} fill={cor} />,
  fechar: () => <Path d="M6 6l12 12M18 6L6 18" />,
  localizacao: (cor) => (
    <>
      <Circle cx={12} cy={12} r={7} />
      <Circle cx={12} cy={12} r={2.5} fill={cor} />
      <Path d="M12 1.5V5M12 19v3.5M1.5 12H5M19 12h3.5" />
    </>
  ),
  mapa: () => <Path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  onibus: (cor) => (
    <>
      <Rect x={4} y={3} width={16} height={15} rx={3} />
      <Path d="M4 11.5h16M7 18v3M17 18v3M9 6h6" />
      <Circle cx={8} cy={15} r={0.8} fill={cor} />
      <Circle cx={16} cy={15} r={0.8} fill={cor} />
    </>
  ),
  parada: (cor) => (
    <>
      <Path d="M12 15v7M8 22h8" />
      <Rect x={4} y={2} width={16} height={13} rx={2.5} />
      <Rect x={8.5} y={6} width={7} height={3} fill={cor} />
      <Circle cx={9} cy={11.3} r={1.3} fill={cor} stroke="none" />
      <Circle cx={15} cy={11.3} r={1.3} fill={cor} stroke="none" />
    </>
  ),
  relogio: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3.5 2" />
    </>
  ),
  'sem-internet': (cor) => (
    <>
      <Path d="M2.5 9.5a14 14 0 0 1 19 0M6 13.3a9 9 0 0 1 12 0M9.3 16.8a4 4 0 0 1 5.4 0" />
      <Circle cx={12} cy={20} r={0.8} fill={cor} />
      <Path d="M4 3l16 18" />
    </>
  ),
  tentar: () => <Path d="M19.5 9A8 8 0 1 0 20 13M20 4v5h-5" />,
  voltar: () => <Path d="M19 12H5M11 6l-6 6 6 6" />,
};

type Props = {
  nome: NomeIcone;
  tamanho?: number;
  cor?: string;
};

/** Só o desenho: o nome para o leitor de tela fica no botão ou no texto ao lado. */
export function Icone({ nome, tamanho = 28, cor = CORES.principal }: Props) {
  return (
    <Svg
      testID={`icone-${nome}`}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke={cor}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {DESENHOS[nome](cor)}
    </Svg>
  );
}

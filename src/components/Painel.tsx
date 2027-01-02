import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CANTO, CORES, TEXTO, TOQUE_MINIMO } from '../utils/tema';
import { Icone, type NomeIcone } from './Icone';

export type Previsao = {
  icone: NomeIcone;
  /** O que aparece na tela, como "6 min". */
  curto: string;
  /** Frase para o leitor de tela. */
  completo: string;
  /** Verdadeiro quando há um ônibus a caminho: aparece bem grande. */
  destaque?: boolean;
};

type Props = {
  icone: NomeIcone;
  titulo: string;
  detalhes?: { icone?: NomeIcone; texto: string }[];
  previsao?: Previsao | null;
  /** Texto completo para o leitor de tela, no lugar do que aparece resumido. */
  descricao: string;
  /** A descrição é para o leitor de tela, quando o texto sozinho não basta. */
  botao?: { icone: NomeIcone; texto: string; descricao?: string; aoTocar: () => void };
};

/** Faixa abaixo do mapa com uma informação e, se houver, uma ação. */
export function Painel({ icone, titulo, detalhes = [], previsao, descricao, botao }: Props) {
  return (
    <View style={styles.painel}>
      <View
        style={styles.informacao}
        accessible
        accessibilityLabel={descricao}
        accessibilityLiveRegion="polite"
      >
        <View style={styles.linha}>
          <Icone nome={icone} />
          <Text style={styles.titulo}>{titulo}</Text>
        </View>
        {detalhes.length > 0 && (
          <View style={styles.detalhes}>
            {detalhes.map((detalhe) => (
              <View key={detalhe.texto} style={styles.detalhe}>
                {detalhe.icone && (
                  <Icone nome={detalhe.icone} tamanho={20} cor={CORES.textoSuave} />
                )}
                <Text style={styles.detalheTexto}>{detalhe.texto}</Text>
              </View>
            ))}
          </View>
        )}
        {previsao && (
          <View style={styles.linha}>
            <Icone nome={previsao.icone} tamanho={previsao.destaque ? 40 : 28} />
            {previsao.destaque ? (
              // Com a letra do aparelho aumentada, encolhe em vez de cortar.
              <Text
                style={[styles.destaque, previsao.curto.length > 6 && styles.destaqueLongo]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {previsao.curto}
              </Text>
            ) : (
              <Text style={styles.previsao}>{previsao.curto}</Text>
            )}
          </View>
        )}
      </View>
      {botao && (
        <Pressable
          onPress={botao.aoTocar}
          accessibilityRole="button"
          accessibilityLabel={botao.descricao ?? botao.texto}
          style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
        >
          <Icone nome={botao.icone} tamanho={32} cor={CORES.textoSobrePrincipal} />
          <Text style={styles.botaoTexto}>{botao.texto}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  painel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 88,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  informacao: { flex: 1, gap: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { flex: 1, fontSize: TEXTO.normal, fontWeight: '600', color: CORES.texto },
  detalhes: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  detalhe: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detalheTexto: { fontSize: 16, color: CORES.textoSuave },
  destaque: { flex: 1, fontSize: TEXTO.gigante, fontWeight: '700', color: CORES.texto },
  /** Para "Chegando" caber ao lado do botão em telas estreitas. */
  destaqueLongo: { fontSize: 28 },
  previsao: { flex: 1, fontSize: TEXTO.normal, color: CORES.texto },
  botao: {
    minWidth: 80,
    maxWidth: 120,
    minHeight: TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: CANTO,
    backgroundColor: CORES.principal,
  },
  botaoPressionado: { opacity: 0.6 },
  botaoTexto: {
    fontSize: TEXTO.pequeno,
    fontWeight: '600',
    textAlign: 'center',
    color: CORES.textoSobrePrincipal,
  },
});

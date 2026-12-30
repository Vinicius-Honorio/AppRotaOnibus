import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  rotulo?: string;
  titulo?: string;
  /** Cada texto ocupa uma linha. */
  detalhes: string[];
  botao?: { texto: string; aoTocar: () => void };
};

/** Faixa abaixo do mapa com uma informação e, se houver, uma ação. */
export function Painel({ rotulo, titulo, detalhes, botao }: Props) {
  return (
    <View style={styles.painel}>
      <View style={styles.descricao} accessibilityLiveRegion="polite">
        {rotulo && <Text style={styles.detalhe}>{rotulo}</Text>}
        {titulo && <Text style={styles.titulo}>{titulo}</Text>}
        {detalhes.map((detalhe) => (
          <Text key={detalhe} style={styles.detalhe}>
            {detalhe}
          </Text>
        ))}
      </View>
      {botao && (
        <Pressable
          onPress={botao.aoTocar}
          accessibilityRole="button"
          style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
        >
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
    minHeight: 72,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  descricao: { flex: 1 },
  titulo: { fontSize: 16, fontWeight: '600', color: '#12324a' },
  detalhe: { fontSize: 14, color: '#4a5b68' },
  botao: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#e8eef2',
  },
  botaoPressionado: { opacity: 0.6 },
  botaoTexto: { fontSize: 14, fontWeight: '600', color: '#12324a' },
});

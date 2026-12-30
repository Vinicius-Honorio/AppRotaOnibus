import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  mensagem: string;
  textoBotao: string;
  aoTocar: () => void;
};

/** Ocupa o lugar do conteúdo que não carregou e oferece uma saída. */
export function MensagemErro({ mensagem, textoBotao, aoTocar }: Props) {
  return (
    <View style={styles.area}>
      <Text style={styles.mensagem} accessibilityRole="alert">
        {mensagem}
      </Text>
      <Pressable
        onPress={aoTocar}
        accessibilityRole="button"
        style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
      >
        <Text style={styles.botaoTexto}>{textoBotao}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  mensagem: { fontSize: 16, textAlign: 'center', color: '#12324a' },
  botao: {
    minHeight: 48,
    marginTop: 16,
    paddingHorizontal: 24,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#12324a',
  },
  botaoPressionado: { opacity: 0.6 },
  botaoTexto: { fontSize: 16, fontWeight: '600', color: '#fff' },
});

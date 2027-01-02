import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CANTO, CORES, TEXTO, TOQUE_MINIMO } from '../utils/tema';
import { Icone, type NomeIcone } from './Icone';

type Props = {
  mensagem: string;
  textoBotao: string;
  aoTocar: () => void;
  icone?: NomeIcone;
  iconeBotao?: NomeIcone;
};

/** Ocupa o lugar do conteúdo que não carregou e oferece uma saída. */
export function MensagemErro({
  mensagem,
  textoBotao,
  aoTocar,
  icone = 'alerta',
  iconeBotao = 'tentar',
}: Props) {
  return (
    <View style={styles.area}>
      <Icone nome={icone} tamanho={88} />
      <Text style={styles.mensagem} accessibilityRole="alert">
        {mensagem}
      </Text>
      <Pressable
        onPress={aoTocar}
        accessibilityRole="button"
        style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
      >
        <Icone nome={iconeBotao} cor={CORES.textoSobrePrincipal} />
        <Text style={styles.botaoTexto}>{textoBotao}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', gap: 20, paddingVertical: 48, paddingHorizontal: 24 },
  mensagem: { fontSize: TEXTO.normal, textAlign: 'center', color: CORES.texto },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: TOQUE_MINIMO,
    paddingHorizontal: 24,
    borderRadius: CANTO,
    backgroundColor: CORES.principal,
  },
  botaoPressionado: { opacity: 0.6 },
  botaoTexto: { fontSize: TEXTO.normal, fontWeight: '600', color: CORES.textoSobrePrincipal },
});

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { CORES, TEXTO } from '../utils/tema';
import { Icone } from './Icone';

type Props = {
  texto: string;
};

export function Carregando({ texto }: Props) {
  return (
    <View style={styles.area} accessibilityLiveRegion="polite">
      <Icone nome="onibus" tamanho={72} />
      <ActivityIndicator size="large" color={CORES.principal} />
      <Text style={styles.texto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', gap: 16, paddingVertical: 48, paddingHorizontal: 24 },
  texto: { fontSize: TEXTO.normal, textAlign: 'center', color: CORES.textoSuave },
});

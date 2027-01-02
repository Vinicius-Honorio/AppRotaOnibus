import { StyleSheet, Text, View } from 'react-native';

import { CORES } from '../utils/tema';
import { Icone, type NomeIcone } from './Icone';

type Props = {
  texto: string;
  icone?: NomeIcone;
};

/** Aviso que não impede o uso da tela. */
export function FaixaAviso({ texto, icone = 'alerta' }: Props) {
  return (
    <View style={styles.faixa} accessibilityLiveRegion="polite">
      <Icone nome={icone} cor={CORES.aviso} />
      <Text style={styles.texto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: CORES.fundoAviso,
  },
  texto: { flex: 1, fontSize: 16, color: CORES.aviso },
});

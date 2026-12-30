import { StyleSheet, Text } from 'react-native';

type Props = {
  texto: string;
};

/** Aviso que não impede o uso da tela. */
export function FaixaAviso({ texto }: Props) {
  return (
    <Text style={styles.faixa} accessibilityLiveRegion="polite">
      {texto}
    </Text>
  );
}

const styles = StyleSheet.create({
  faixa: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    fontSize: 14,
    textAlign: 'center',
    color: '#4a3500',
    backgroundColor: '#ffe9ad',
  },
});

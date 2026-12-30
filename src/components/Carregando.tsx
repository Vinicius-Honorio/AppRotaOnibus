import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

type Props = {
  texto: string;
};

export function Carregando({ texto }: Props) {
  return (
    <View style={styles.area} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color="#12324a" />
      <Text style={styles.texto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  texto: { marginTop: 12, fontSize: 15, color: '#4a5b68' },
});

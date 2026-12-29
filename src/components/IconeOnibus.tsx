import { StyleSheet, View } from 'react-native';

type Props = {
  paraEsquerda?: boolean;
};

/**
 * Mini ônibus visto de lado, desenhado com Views. Fontes de ícones podem ainda não
 * ter carregado quando o mapa gera a imagem do marcador, que sairia vazia.
 */
export function IconeOnibus({ paraEsquerda = false }: Props) {
  return (
    <View style={styles.area}>
      <View style={[styles.desenho, paraEsquerda && styles.espelhado]}>
        <View style={styles.carroceria}>
          <View style={[styles.janela, { left: 3 }]} />
          <View style={[styles.janela, { left: 12 }]} />
          <View style={styles.porta} />
          <View style={styles.parabrisa} />
          <View style={styles.faixa} />
          <View style={styles.farol} />
        </View>
        <View style={[styles.roda, { left: 7 }]} />
        <View style={[styles.roda, { left: 32 }]} />
      </View>
    </View>
  );
}

const VIDRO = '#d6ecf8';

const styles = StyleSheet.create({
  area: { width: 50, height: 26 },
  desenho: { width: 50, height: 26 },
  espelhado: { transform: [{ scaleX: -1 }] },
  carroceria: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 50,
    height: 22,
    borderWidth: 2,
    borderColor: '#fff',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#12324a',
  },
  janela: {
    position: 'absolute',
    top: 3,
    width: 8,
    height: 6,
    borderRadius: 1,
    backgroundColor: VIDRO,
  },
  faixa: {
    position: 'absolute',
    left: 0,
    top: 11,
    width: 21,
    height: 2,
    backgroundColor: '#ffc93c',
  },
  porta: {
    position: 'absolute',
    left: 23,
    top: 3,
    width: 6,
    height: 13,
    borderRadius: 1,
    backgroundColor: VIDRO,
  },
  parabrisa: {
    position: 'absolute',
    left: 32,
    top: 3,
    width: 14,
    height: 7,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 1,
    borderTopLeftRadius: 1,
    borderBottomLeftRadius: 1,
    backgroundColor: VIDRO,
  },
  farol: {
    position: 'absolute',
    left: 43,
    top: 12,
    width: 3,
    height: 3,
    borderRadius: 1,
    backgroundColor: '#ffc93c',
  },
  roda: {
    position: 'absolute',
    top: 16,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 3,
    borderColor: '#1c1c1c',
    backgroundColor: '#fff',
  },
});

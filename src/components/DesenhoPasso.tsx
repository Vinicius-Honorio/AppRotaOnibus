import { StyleSheet, Text, View } from 'react-native';

import { IconeOnibus } from './IconeOnibus';

/*
 * Desenhos do passo a passo, feitos com Views para não depender de imagens nem de internet.
 * Os textos não crescem com a letra do aparelho porque fazem parte do desenho.
 */

/** Círculos que indicam onde a pessoa deve tocar. */
function Toque() {
  return (
    <View style={styles.toque}>
      <View style={styles.toqueCentro} />
    </View>
  );
}

function CartaoDaLinha({ numero, destaque = false }: { numero: string; destaque?: boolean }) {
  return (
    <View style={[styles.cartao, destaque && styles.cartaoDestaque]}>
      <View style={styles.numero}>
        <Text allowFontScaling={false} style={styles.numeroTexto}>
          {numero}
        </Text>
      </View>
      <View style={styles.riscos}>
        <View style={styles.risco} />
        <View style={[styles.risco, styles.riscoCurto]} />
      </View>
    </View>
  );
}

/** Lista de linhas, com o toque em uma delas. */
export function DesenhoEscolherLinha() {
  return (
    <View style={styles.quadro}>
      <CartaoDaLinha numero="10" />
      <CartaoDaLinha numero="35" destaque />
      <CartaoDaLinha numero="60" />
      <View style={[styles.solto, { left: 190, top: 92 }]}>
        <Toque />
      </View>
    </View>
  );
}

/** Mapa com a rota, as paradas e um ônibus. */
export function DesenhoMapa() {
  return (
    <View style={[styles.quadro, styles.mapa]}>
      <View style={[styles.rua, { left: 0, top: 62, width: 260, height: 12 }]} />
      <View style={[styles.rua, { left: 176, top: 0, width: 12, height: 220 }]} />
      <View style={styles.rota} />
      <View style={[styles.parada, { left: 39, top: 20 }]} />
      <View style={[styles.parada, { left: 39, top: 84 }]} />
      <View style={[styles.parada, { left: 212, top: 158 }]} />
      <View style={[styles.solto, { left: 110, top: 156 }]}>
        <View style={styles.onibusGrande}>
          <IconeOnibus />
        </View>
      </View>
    </View>
  );
}

/** Parada tocada, com o tempo que falta para o ônibus. */
export function DesenhoPrevisao() {
  return (
    <View style={styles.quadro}>
      <View style={styles.balao}>
        <View style={styles.onibusMedio}>
          <IconeOnibus />
        </View>
        <Text allowFontScaling={false} style={styles.minutos}>
          6 min
        </Text>
      </View>
      <View style={styles.pontaDoBalao} />
      <View style={styles.paradaTocada}>
        <View style={styles.trecho} />
        <Toque />
      </View>
    </View>
  );
}

/** Linha marcada com a estrela. */
export function DesenhoFavorita() {
  return (
    <View style={styles.quadro}>
      <Text allowFontScaling={false} style={styles.estrela}>
        ★
      </Text>
      <CartaoDaLinha numero="35" destaque />
    </View>
  );
}

const AZUL = '#12324a';
const AMARELO = '#ffc93c';
const COR_DA_LINHA = '#1a5fb4';

const styles = StyleSheet.create({
  quadro: {
    width: 260,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#e8eef2',
  },
  solto: { position: 'absolute' },

  toque: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 4,
    borderColor: AZUL,
    backgroundColor: AMARELO,
  },
  toqueCentro: { width: 20, height: 20, borderRadius: 10, backgroundColor: AZUL },

  cartao: {
    width: 200,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  cartaoDestaque: { width: 224, height: 64, borderWidth: 4, borderColor: AMARELO },
  numero: {
    width: 48,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: COR_DA_LINHA,
  },
  numeroTexto: { fontSize: 20, fontWeight: '700', color: '#fff' },
  riscos: { marginLeft: 12, gap: 8 },
  risco: { width: 92, height: 8, borderRadius: 4, backgroundColor: '#7b8b97' },
  riscoCurto: { width: 56, backgroundColor: '#c5d0d8' },

  mapa: { backgroundColor: '#dcebd9' },
  rua: { position: 'absolute', backgroundColor: '#fff' },
  rota: {
    position: 'absolute',
    left: 46,
    top: 28,
    width: 174,
    height: 148,
    borderLeftWidth: 10,
    borderBottomWidth: 10,
    borderBottomLeftRadius: 40,
    borderColor: COR_DA_LINHA,
  },
  parada: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 5,
    borderColor: COR_DA_LINHA,
    backgroundColor: '#fff',
  },
  onibusGrande: { transform: [{ scale: 2.2 }] },

  balao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 30,
    paddingVertical: 14,
    paddingLeft: 34,
    paddingRight: 18,
    borderRadius: 18,
    backgroundColor: AMARELO,
  },
  onibusMedio: { transform: [{ scale: 1.5 }] },
  minutos: { fontSize: 40, fontWeight: '800', color: AZUL },
  pontaDoBalao: {
    width: 24,
    height: 24,
    marginTop: -24,
    backgroundColor: AMARELO,
    transform: [{ rotate: '45deg' }],
  },
  paradaTocada: { width: 260, alignItems: 'center', justifyContent: 'center' },
  trecho: { position: 'absolute', width: 260, height: 10, backgroundColor: COR_DA_LINHA },

  estrela: { fontSize: 110, lineHeight: 120, color: '#b26a00' },
});

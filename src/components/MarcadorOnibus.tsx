import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

import type { Onibus } from '../types/transporte';
import { paraLngLat } from '../utils/geografia';
import { usePosicaoAnimada } from '../utils/usePosicaoAnimada';
import { IconeOnibus } from './IconeOnibus';

type Props = {
  onibus: Onibus;
  /** Tempo que o ônibus leva para deslizar até uma posição nova. */
  duracaoMs: number;
  aoTocar: () => void;
};

export function MarcadorOnibus({ onibus, duracaoMs, aoTocar }: Props) {
  const posicao = usePosicaoAnimada(onibus, duracaoMs);
  const { direcaoGraus } = onibus;

  return (
    <Marker lngLat={paraLngLat(posicao)} onPress={aoTocar}>
      <View style={styles.area} accessible accessibilityLabel={`Ônibus ${onibus.id}`}>
        {/* Só a seta gira, para o ônibus ficar sempre em pé. */}
        {direcaoGraus !== null && (
          <View style={[styles.direcao, { transform: [{ rotate: `${direcaoGraus}deg` }] }]}>
            <View style={styles.seta} />
          </View>
        )}
        <IconeOnibus paraEsquerda={(direcaoGraus ?? 0) > 180} />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  // A seta precisa caber aqui dentro: o Android corta o que passa da área do marcador.
  area: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  direcao: { position: 'absolute', width: 72, height: 72, alignItems: 'center' },
  seta: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#12324a',
  },
});

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Onibus } from '../types/transporte';
import { formatarHorario } from '../utils/formatarHorario';
import { IconeOnibus } from './IconeOnibus';
import { MarcadorMovel } from './MarcadorMovel';

type Props = {
  onibus: Onibus;
  /** Tempo que o ônibus leva para deslizar até uma posição nova. */
  duracaoMs: number;
};

export function MarcadorOnibus({ onibus, duracaoMs }: Props) {
  // Guarda a posição anterior para que um marcador recriado parta dela, sem pular.
  const [{ anterior, atual }, setPosicoes] = useState({ anterior: onibus, atual: onibus });
  if (atual !== onibus) {
    setPosicoes({ anterior: atual, atual: onibus });
  }

  const paraEsquerda = (onibus.direcaoGraus ?? 0) > 180;

  return (
    <>
      {/* A seta gira em um marcador separado para o ônibus ficar sempre em pé. */}
      {onibus.direcaoGraus !== null && (
        <MarcadorMovel
          origem={anterior}
          destino={onibus}
          duracaoMs={duracaoMs}
          anchor={{ x: 0.5, y: 0.5 }}
          flat
          rotation={onibus.direcaoGraus}
          zIndex={2}
          tappable={false}
        >
          <View style={styles.direcao}>
            <View style={styles.seta} />
          </View>
        </MarcadorMovel>
      )}
      <MarcadorMovel
        // A key recria o marcador, e a imagem dele, quando o ônibus vira de lado.
        key={paraEsquerda ? 'esquerda' : 'direita'}
        origem={anterior}
        destino={onibus}
        duracaoMs={duracaoMs}
        title={`Ônibus ${onibus.id}`}
        description={`${onibus.velocidadeKmH} km/h · posição das ${formatarHorario(onibus.atualizadoEm)}`}
        anchor={{ x: 0.5, y: 0.5 }}
        zIndex={3}
      >
        <IconeOnibus paraEsquerda={paraEsquerda} />
      </MarcadorMovel>
    </>
  );
}

const styles = StyleSheet.create({
  direcao: { width: 80, height: 80, alignItems: 'center' },
  seta: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#12324a',
  },
});

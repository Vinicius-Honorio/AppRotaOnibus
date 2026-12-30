import { useEffect, useRef, useState, type ComponentProps } from 'react';
import type { MapMarker } from 'react-native-maps';

import type { Coordenada } from '../types/transporte';
import { distanciaEmMetros } from '../utils/distancia';
import { MarcadorDesenhado } from './MarcadorDesenhado';

/** Acima disso não é um trecho percorrido: a gravação recomeçou ou o sinal voltou. */
const DISTANCIA_MAXIMA_ANIMADA_METROS = 1000;

type Props = Omit<ComponentProps<typeof MarcadorDesenhado>, 'coordinate' | 'ref'> & {
  /** Onde o marcador aparece ao ser criado. */
  origem: Coordenada;
  destino: Coordenada;
  duracaoMs: number;
};

/** Marcador que desliza até o destino sempre que ele muda. */
export function MarcadorMovel({ origem, destino, duracaoMs, ...props }: Props) {
  const marcador = useRef<MapMarker>(null);
  // Fica fixa: mudar `coordinate` faria o marcador pular. Quem o move é a animação.
  const [inicial] = useState(origem);
  const ultima = useRef(origem);
  const { latitude, longitude } = destino;

  useEffect(() => {
    const proxima = { latitude, longitude };
    const distancia = distanciaEmMetros(ultima.current, proxima);
    ultima.current = proxima;

    if (distancia === 0) return;
    if (distancia > DISTANCIA_MAXIMA_ANIMADA_METROS) {
      marcador.current?.setCoordinates(proxima);
    } else {
      marcador.current?.animateMarkerToCoordinate(proxima, duracaoMs);
    }
  }, [latitude, longitude, duracaoMs]);

  return <MarcadorDesenhado {...props} ref={marcador} coordinate={inicial} />;
}

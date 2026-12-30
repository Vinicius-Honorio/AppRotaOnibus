import { useEffect, useState, type Ref } from 'react';
import { Marker, type MapMarker, type MapMarkerProps } from 'react-native-maps';

const TEMPO_PARA_DESENHAR_MS = 1000;

type Props = Omit<MapMarkerProps, 'tracksViewChanges'> & {
  ref?: Ref<MapMarker>;
};

/**
 * Marcador cujo ícone é feito com Views.
 *
 * O Android transforma o ícone em imagem e, se fizer isso cedo demais, ela sai
 * incompleta. Por isso o marcador acompanha o desenho no início e só depois para,
 * o que gera a imagem final e evita o custo de redesenhar sempre.
 */
export function MarcadorDesenhado(props: Props) {
  const [desenhando, setDesenhando] = useState(true);

  useEffect(() => {
    const espera = setTimeout(() => setDesenhando(false), TEMPO_PARA_DESENHAR_MS);
    return () => clearTimeout(espera);
  }, []);

  return <Marker {...props} tracksViewChanges={desenhando} />;
}

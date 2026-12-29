import { useEffect, useState } from 'react';
import { Marker, type MapMarkerProps } from 'react-native-maps';

const TEMPO_PARA_DESENHAR_MS = 1000;

/**
 * Marcador cujo ícone é feito com Views.
 *
 * O Android transforma o ícone em imagem e, se fizer isso cedo demais, ela sai
 * incompleta. Por isso o marcador acompanha o desenho no início e só depois para,
 * o que gera a imagem final e evita o custo de redesenhar sempre.
 */
export function MarcadorDesenhado(props: Omit<MapMarkerProps, 'tracksViewChanges'>) {
  const [desenhando, setDesenhando] = useState(true);

  useEffect(() => {
    const espera = setTimeout(() => setDesenhando(false), TEMPO_PARA_DESENHAR_MS);
    return () => clearTimeout(espera);
  }, []);

  return <Marker {...props} tracksViewChanges={desenhando} />;
}

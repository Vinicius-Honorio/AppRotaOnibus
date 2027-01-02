import type {
  CameraProps,
  GeoJSONSourceProps,
  MapProps,
  MarkerProps,
} from '@maplibre/maplibre-react-native';
import { useImperativeHandle } from 'react';
import { View } from 'react-native';

/** Chamada que move o mapa, para os testes conferirem. */
export const fitBounds = jest.fn();

export function Map(props: MapProps) {
  return <View testID="mapa" {...(props as object)} />;
}

export function Camera({ ref }: CameraProps) {
  useImperativeHandle(ref, () => ({ fitBounds }) as never);
  return null;
}

/** Cada ponto com nome vira um marcador que pode ser tocado, como no mapa de verdade. */
export function GeoJSONSource({ id, data, onPress }: GeoJSONSourceProps) {
  const { features } = data as GeoJSON.FeatureCollection;
  const pontos = features.filter(({ properties }) => properties?.nome);

  return (
    <View testID={id} {...{ data }}>
      {pontos.map((ponto) => (
        <View
          key={ponto.properties?.id}
          testID="marcador"
          accessibilityLabel={ponto.properties?.nome}
          {...{
            onPress: () =>
              onPress?.({
                nativeEvent: {
                  features: [ponto],
                  lngLat: (ponto.geometry as GeoJSON.Point).coordinates,
                },
              } as never),
          }}
        />
      ))}
    </View>
  );
}

export function Layer() {
  return null;
}

export function Marker({ children, ...props }: MarkerProps) {
  return (
    <View testID="marcador-onibus" {...(props as object)}>
      {children}
    </View>
  );
}

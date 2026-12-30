import { useEffect, useImperativeHandle } from 'react';
import { View } from 'react-native';
import type { MapMarkerProps, MapPolylineProps, MapViewProps } from 'react-native-maps';

/** Chamadas que movem o mapa e os marcadores, para os testes conferirem. */
export const animateToRegion = jest.fn();
export const setCoordinates = jest.fn();
export const animateMarkerToCoordinate = jest.fn();

export default function MapView({ ref, onMapReady, ...props }: MapViewProps & { ref?: never }) {
  useImperativeHandle(ref, () => ({ animateToRegion }));

  useEffect(() => {
    onMapReady?.({} as never);
    // O mapa de verdade avisa uma vez só que está pronto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <View testID="mapa" {...props} />;
}

export function Marker({ ref, ...props }: MapMarkerProps & { ref?: never }) {
  useImperativeHandle(ref, () => ({ setCoordinates, animateMarkerToCoordinate }));
  return <View testID="marcador" accessibilityLabel={props.title} {...(props as object)} />;
}

export function Polyline(props: MapPolylineProps) {
  return <View testID="trajeto" {...(props as object)} />;
}

import type { StyleSpecification } from '@maplibre/maplibre-react-native';

/** Mapa do OpenFreeMap, que não pede chave. Para trocar de serviço, basta mudar o endereço. */
export const ESTILO_DO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

/** Sem um estilo carregado, o MapLibre não desenha nem a rota. Este não depende da internet. */
export const ESTILO_SEM_FUNDO: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': '#e8eef2' } }],
};

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  getForegroundPermissionsAsync,
  watchPositionAsync,
  type LocationObject,
  type LocationPermissionResponse,
} from 'expo-location';
import { BackHandler } from 'react-native';

import App from '../App';
import { buscarLinha, listarLinhas } from '../src/services/linhasService';
import { buscarOnibusDaLinha } from '../src/services/onibusService';
import type { Linha, LinhaDetalhada, Onibus } from '../src/types/transporte';
import { fitBounds } from './mapaSimulado';

jest.mock('../src/services/linhasService');
jest.mock('../src/services/onibusService');

const INTERVALO_ATUALIZACAO_MS = 10_000;
const FALHA_AO_CARREGAR = 'Não foi possível carregar esta linha.';

const LINHA: Linha = {
  id: 'id-35',
  numero: '35',
  nome: 'Terminal Madureira - Terminal Alvorada',
  tipo: 'Parador',
  cor: '#4A86E8',
  corTexto: '#FFFFFF',
};

const PARADA_A = { id: 'a', nome: 'Parada A', latitude: -22.9, longitude: -43.3 };
const PARADA_B = { id: 'b', nome: 'Parada B', latitude: -22.95, longitude: -43.3 };
const PONTOS = [PARADA_A, PARADA_B].map(({ latitude, longitude }) => ({ latitude, longitude }));

const DETALHES: LinhaDetalhada = {
  ...LINHA,
  velocidadeMediaKmH: 20,
  trajetos: [
    { sentido: 'ida', destino: 'Terminal Alvorada', pontos: PONTOS, paradas: [PARADA_A, PARADA_B] },
  ],
};

function onibusEm(latitude: number): Onibus {
  return {
    id: '101',
    linhaId: LINHA.id,
    sentido: 'ida',
    latitude,
    longitude: -43.3,
    velocidadeKmH: 30,
    direcaoGraus: null,
    atualizadoEm: Date.now(),
  };
}

function latitudeDoOnibus() {
  return screen.getByTestId('marcador-onibus').props.lngLat[1];
}

async function avancar(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function abrirMapa() {
  await render(<App />);
  await fireEvent.press(await screen.findByText(LINHA.nome));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(listarLinhas).mockReset().mockResolvedValue([LINHA]);
  jest.mocked(buscarLinha).mockReset().mockResolvedValue(DETALHES);
  jest.mocked(buscarOnibusDaLinha).mockReset().mockResolvedValue([]);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Mapa da linha', () => {
  test('CT-23: falha ao carregar a linha', async () => {
    jest.mocked(buscarLinha).mockRejectedValueOnce(new Error('falha simulada'));
    await abrirMapa();

    expect(await screen.findByText(FALHA_AO_CARREGAR)).toBeOnTheScreen();
    expect(screen.queryByTestId('mapa')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Tentar de novo'));

    expect(await screen.findByTestId('mapa')).toBeOnTheScreen();
    expect(screen.queryByText(FALHA_AO_CARREGAR)).not.toBeOnTheScreen();
  });

  test('CT-24: botão voltar do Android', async () => {
    const ouvir = jest.spyOn(BackHandler, 'addEventListener');
    await abrirMapa();
    await screen.findByTestId('mapa');
    const aoVoltar = ouvir.mock.calls.findLast(([evento]) => evento === 'hardwareBackPress')?.[1];

    let tratado: boolean | null | undefined;
    await act(async () => {
      tratado = aoVoltar?.({} as never);
    });

    // Sem o verdadeiro, o Android também fecharia o app.
    expect(tratado).toBe(true);
    expect(await screen.findByLabelText('Buscar linha por número ou nome')).toBeOnTheScreen();
    expect(screen.queryByTestId('mapa')).not.toBeOnTheScreen();
  });

  // Cada 0,001 grau de latitude dá cerca de 111 metros.
  test.each([
    { distancia: '500 metros', graus: 0.0045, resultado: 'desliza', desliza: true },
    { distancia: '2 km', graus: 0.018, resultado: 'pula', desliza: false },
  ])('CT-25: ônibus a $distancia da posição anterior $resultado', async ({ graus, desliza }) => {
    jest.mocked(buscarOnibusDaLinha).mockResolvedValue([onibusEm(-22.91)]);
    await abrirMapa();
    await screen.findByLabelText('Ônibus 101');
    expect(latitudeDoOnibus()).toBe(-22.91);

    const destino = -22.91 - graus;
    jest.mocked(buscarOnibusDaLinha).mockResolvedValue([onibusEm(destino)]);
    await avancar(INTERVALO_ATUALIZACAO_MS);
    await avancar(1000);

    if (desliza) {
      expect(latitudeDoOnibus()).toBeLessThan(-22.91);
      expect(latitudeDoOnibus()).toBeGreaterThan(destino);
      await avancar(INTERVALO_ATUALIZACAO_MS);
    }
    expect(latitudeDoOnibus()).toBe(destino);
  });
});

describe('Minha localização', () => {
  test('CT-26: ver no mapa a parada mais próxima', async () => {
    const minhaPosicao = { latitude: -22.91, longitude: -43.32 };
    jest
      .mocked(getForegroundPermissionsAsync)
      .mockResolvedValueOnce({ granted: true } as LocationPermissionResponse);
    jest.mocked(watchPositionAsync).mockImplementationOnce(async (_opcoes, aoMudar) => {
      aoMudar({ coords: minhaPosicao } as LocationObject);
      return { remove: jest.fn() };
    });
    await abrirMapa();

    await fireEvent.press(await screen.findByLabelText('Ver no mapa'));

    expect(fitBounds).toHaveBeenCalledTimes(1);
    const [oeste, sul, leste, norte] = fitBounds.mock.calls[0][0];
    for (const ponto of [minhaPosicao, PARADA_A]) {
      expect(ponto.latitude).toBeGreaterThanOrEqual(sul);
      expect(ponto.latitude).toBeLessThanOrEqual(norte);
      expect(ponto.longitude).toBeGreaterThanOrEqual(oeste);
      expect(ponto.longitude).toBeLessThanOrEqual(leste);
    }
    // Aproxima: a área não chega a incluir a outra parada.
    expect(PARADA_B.latitude).toBeLessThan(sul);
  });
});

describe('Previsão de chegada', () => {
  test('CT-27: fechar a parada escolhida', async () => {
    await abrirMapa();
    await fireEvent.press(await screen.findByLabelText('Parada B'));
    expect(screen.getByLabelText(/^Parada escolhida: Parada B/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Fechar'));

    expect(screen.queryByLabelText(/^Parada escolhida/)).not.toBeOnTheScreen();
    expect(screen.getByText('Perto de mim')).toBeOnTheScreen();
  });
});

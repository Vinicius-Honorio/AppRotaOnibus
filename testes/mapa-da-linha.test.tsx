import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useNetworkState } from 'expo-network';

import App from '../App';
import { buscarLinha, listarLinhas } from '../src/services/linhasService';
import { buscarOnibusDaLinha } from '../src/services/onibusService';
import type { Linha, LinhaDetalhada, Onibus } from '../src/types/transporte';

jest.mock('../src/services/linhasService');
jest.mock('../src/services/onibusService');

const INTERVALO_ATUALIZACAO_MS = 10_000;
const FALHA_AO_ATUALIZAR = 'Não foi possível atualizar os ônibus. Tentando de novo…';

const LINHA_35: Linha = {
  id: 'id-35',
  numero: '35',
  nome: 'Terminal Madureira - Terminal Alvorada',
  tipo: 'Parador',
  cor: '#4A86E8',
  corTexto: '#FFFFFF',
};

const PONTOS_IDA = [
  { latitude: -22.87, longitude: -43.34 },
  { latitude: -23.0, longitude: -43.36 },
];
const PONTOS_VOLTA = [
  { latitude: -23.0, longitude: -43.37 },
  { latitude: -22.87, longitude: -43.35 },
];

const DETALHES_35: LinhaDetalhada = {
  ...LINHA_35,
  velocidadeMediaKmH: 20,
  trajetos: [
    {
      sentido: 'ida',
      destino: 'Terminal Alvorada',
      pontos: PONTOS_IDA,
      paradas: [
        { ...PONTOS_IDA[0], id: 'ida-1', nome: 'Parada A da ida' },
        { ...PONTOS_IDA[1], id: 'ida-2', nome: 'Parada B da ida' },
      ],
    },
    {
      sentido: 'volta',
      destino: 'Terminal Paulo da Portela',
      pontos: PONTOS_VOLTA,
      paradas: [
        { ...PONTOS_VOLTA[0], id: 'volta-1', nome: 'Parada A da volta' },
        { ...PONTOS_VOLTA[1], id: 'volta-2', nome: 'Parada B da volta' },
      ],
    },
  ],
};

const ONIBUS_IDA: Onibus = {
  id: '101',
  linhaId: LINHA_35.id,
  sentido: 'ida',
  latitude: -22.9,
  longitude: -43.34,
  velocidadeKmH: 30,
  direcaoGraus: 90,
  atualizadoEm: 0,
};
const ONIBUS: Onibus[] = [
  ONIBUS_IDA,
  { ...ONIBUS_IDA, id: '102', latitude: -22.95 },
  { ...ONIBUS_IDA, id: '201', sentido: 'volta', longitude: -43.36 },
];

/** Nomes das paradas e dos ônibus no mapa. */
function titulosNoMapa() {
  return screen
    .queryAllByLabelText(/^(Parada|Ônibus) /)
    .map((marcador) => marcador.props.accessibilityLabel);
}

/** Coordenadas do trajeto desenhado, com a longitude antes da latitude. */
function trajetoNoMapa() {
  const { features } = screen.getByTestId('rota').props.data as GeoJSON.FeatureCollection;
  const trajeto = features.find(({ properties }) => properties?.tipo === 'trajeto');
  return (trajeto?.geometry as GeoJSON.LineString).coordinates;
}

function paraLngLat(pontos: { latitude: number; longitude: number }[]) {
  return pontos.map(({ latitude, longitude }) => [longitude, latitude]);
}

async function abrirMapa() {
  await render(<App />);
  await fireEvent.press(await screen.findByText(LINHA_35.nome));
}

async function esperarProximaAtualizacao() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(INTERVALO_ATUALIZACAO_MS);
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(listarLinhas).mockReset().mockResolvedValue([LINHA_35]);
  jest.mocked(buscarLinha).mockReset().mockResolvedValue(DETALHES_35);
  jest.mocked(buscarOnibusDaLinha).mockReset().mockResolvedValue(ONIBUS);
  jest
    .mocked(useNetworkState)
    .mockReturnValue({ isConnected: true, isInternetReachable: true });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Mapa da linha', () => {
  test('CT-09: trocar o sentido', async () => {
    await abrirMapa();
    expect(
      await screen.findByRole('button', { name: 'Para Terminal Alvorada', selected: true }),
    ).toBeOnTheScreen();
    expect(trajetoNoMapa()).toEqual(paraLngLat(PONTOS_IDA));
    expect(titulosNoMapa()).toEqual([
      'Parada A da ida',
      'Parada B da ida',
      'Ônibus 101',
      'Ônibus 102',
    ]);

    await fireEvent.press(screen.getByLabelText('Para Terminal Paulo da Portela'));

    expect(
      screen.getByRole('button', { name: 'Para Terminal Paulo da Portela', selected: true }),
    ).toBeOnTheScreen();
    expect(trajetoNoMapa()).toEqual(paraLngLat(PONTOS_VOLTA));
    expect(titulosNoMapa()).toEqual(['Parada A da volta', 'Parada B da volta', 'Ônibus 201']);
    const resumo = within(screen.getByLabelText('1 ônibus neste sentido'));
    expect(resumo.getByTestId('icone-onibus')).toBeOnTheScreen();
    expect(resumo.getByText('1')).toBeOnTheScreen();
  });

  test('CT-10: falha ao atualizar os ônibus', async () => {
    await abrirMapa();
    await screen.findByTestId('mapa');
    const antes = titulosNoMapa();
    expect(antes).toEqual(expect.arrayContaining(['Ônibus 101', 'Ônibus 102']));
    expect(screen.queryByText(FALHA_AO_ATUALIZAR)).not.toBeOnTheScreen();

    jest.mocked(buscarOnibusDaLinha).mockRejectedValueOnce(new Error('falha simulada'));
    await esperarProximaAtualizacao();

    expect(screen.getByText(FALHA_AO_ATUALIZAR)).toBeOnTheScreen();
    expect(titulosNoMapa()).toEqual(antes);

    await esperarProximaAtualizacao();

    expect(screen.queryByText(FALHA_AO_ATUALIZAR)).not.toBeOnTheScreen();
    expect(titulosNoMapa()).toEqual(antes);
  });

  test('CT-11: linha não encontrada', async () => {
    jest.mocked(buscarLinha).mockResolvedValue(null);
    await abrirMapa();

    expect(await screen.findByText('Esta linha não foi encontrada.')).toBeOnTheScreen();
    expect(screen.queryByTestId('mapa')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Voltar para a lista'));

    expect(await screen.findByLabelText('Buscar linha por número ou nome')).toBeOnTheScreen();
    expect(await screen.findByText(LINHA_35.nome)).toBeOnTheScreen();
    expect(screen.queryByText('Esta linha não foi encontrada.')).not.toBeOnTheScreen();
  });

  test('CT-12: sem internet', async () => {
    jest
      .mocked(useNetworkState)
      .mockReturnValue({ isConnected: false, isInternetReachable: false });
    await abrirMapa();

    expect(
      await screen.findByText('Sem conexão com a internet. O mapa pode aparecer incompleto.'),
    ).toBeOnTheScreen();
  });

  test('CT-28: ver os dados de um ônibus', async () => {
    await abrirMapa();
    await fireEvent.press(await screen.findByLabelText('Ônibus 101'));

    const painel = within(
      screen.getByLabelText(
        /^Ônibus escolhido: 101\. 30 km\/h\. Posição das \d{2}:\d{2}:\d{2}$/,
      ),
    );
    expect(painel.getByText('Ônibus 101')).toBeOnTheScreen();
    expect(painel.getByText('30 km/h')).toBeOnTheScreen();
    expect(painel.getByText(/^\d{2}:\d{2}:\d{2}$/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Parada B da ida'));

    expect(screen.queryByLabelText(/^Ônibus escolhido/)).not.toBeOnTheScreen();
    expect(screen.getByLabelText(/^Parada escolhida: Parada B da ida/)).toBeOnTheScreen();
  });

  test('CT-29: falha ao carregar o mapa de fundo', async () => {
    const aviso = 'O mapa de fundo não carregou. A rota continua visível.';
    await abrirMapa();
    const estiloNormal = (await screen.findByTestId('mapa')).props.mapStyle;

    await fireEvent(screen.getByTestId('mapa'), 'didFailLoadingMap');

    expect(screen.getByText(aviso)).toBeOnTheScreen();
    // O estilo reserva não pode depender da internet.
    expect(screen.getByTestId('mapa').props.mapStyle).toMatchObject({ sources: {} });
    expect(trajetoNoMapa()).toEqual(paraLngLat(PONTOS_IDA));

    const rede = jest.mocked(useNetworkState);
    rede.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await esperarProximaAtualizacao();
    rede.mockReturnValue({ isConnected: true, isInternetReachable: true });
    await esperarProximaAtualizacao();

    expect(screen.getByTestId('mapa').props.mapStyle).toBe(estiloNormal);
    expect(screen.queryByText(aviso)).not.toBeOnTheScreen();
  });
});

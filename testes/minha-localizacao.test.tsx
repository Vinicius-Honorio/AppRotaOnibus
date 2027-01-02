import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  getForegroundPermissionsAsync,
  requestForegroundPermissionsAsync,
  watchPositionAsync,
  type LocationObject,
  type LocationPermissionResponse,
} from 'expo-location';
import { Linking } from 'react-native';

import App from '../App';
import { buscarLinha, listarLinhas } from '../src/services/linhasService';
import { buscarOnibusDaLinha } from '../src/services/onibusService';
import type { Linha, LinhaDetalhada, Parada } from '../src/types/transporte';

jest.mock('../src/services/linhasService');
jest.mock('../src/services/onibusService');

const MINHA_POSICAO = { latitude: -22.9, longitude: -43.3 };

/** Parada ao norte da minha posição. Cada 0,001 grau dá cerca de 111 metros. */
function parada(nome: string, grausAoNorte: number): Parada {
  return {
    id: nome,
    nome,
    latitude: MINHA_POSICAO.latitude + grausAoNorte,
    longitude: MINHA_POSICAO.longitude,
  };
}

// A parada mais próxima de todas fica na volta, para conferir que o sentido é respeitado.
const PARADAS_IDA = [parada('Ida longe', 0.03), parada('Ida perto', 0.0045), parada('Ida fim', 0.05)];
const PARADAS_VOLTA = [parada('Volta longe', 0.05), parada('Volta perto', 0.0018)];

const LINHA: Linha = {
  id: 'id-10',
  numero: '10',
  nome: 'Santa Cruz - Terminal Alvorada',
  tipo: 'Expresso',
  cor: '#4A86E8',
  corTexto: '#FFFFFF',
};
const LINHA_DETALHADA: LinhaDetalhada = {
  ...LINHA,
  velocidadeMediaKmH: 20,
  trajetos: [
    { sentido: 'ida', destino: 'Terminal Alvorada', pontos: PARADAS_IDA, paradas: PARADAS_IDA },
    { sentido: 'volta', destino: 'Santa Cruz', pontos: PARADAS_VOLTA, paradas: PARADAS_VOLTA },
  ],
};

function permissao(granted: boolean, canAskAgain = true) {
  return { granted, canAskAgain } as LocationPermissionResponse;
}

async function abrirMapa() {
  await render(<App />);
  await fireEvent.press(await screen.findByText(LINHA.nome));
  await screen.findByTestId('mapa');
}

beforeEach(() => {
  jest.mocked(listarLinhas).mockReset().mockResolvedValue([LINHA]);
  jest.mocked(buscarLinha).mockReset().mockResolvedValue(LINHA_DETALHADA);
  jest.mocked(buscarOnibusDaLinha).mockReset().mockResolvedValue([]);

  jest.mocked(getForegroundPermissionsAsync).mockReset().mockResolvedValue(permissao(false));
  jest.mocked(requestForegroundPermissionsAsync).mockReset().mockResolvedValue(permissao(true));
  // Por padrão, o aparelho informa a posição assim que o app começa a acompanhar.
  jest
    .mocked(watchPositionAsync)
    .mockReset()
    .mockImplementation(async (_opcoes, aoMudar) => {
      aoMudar({ coords: MINHA_POSICAO } as LocationObject);
      return { remove: jest.fn() };
    });
});

describe('Minha localização', () => {
  test('CT-14: ver a parada mais próxima', async () => {
    await abrirMapa();
    expect(requestForegroundPermissionsAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Perto de mim'));

    expect(
      await screen.findByLabelText(/^Parada mais próxima: Ida perto\. 500 m em linha reta/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Ida perto')).toBeOnTheScreen();
    expect(screen.getByText('500 m')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Para Santa Cruz'));

    expect(screen.getByText('Volta perto')).toBeOnTheScreen();
    expect(screen.getByText('200 m')).toBeOnTheScreen();
    expect(screen.queryByText('Ida perto')).not.toBeOnTheScreen();
  });

  test('CT-15: negar a permissão, com o aparelho ainda permitindo perguntar', async () => {
    jest.mocked(requestForegroundPermissionsAsync).mockResolvedValue(permissao(false, true));
    await abrirMapa();

    await fireEvent.press(screen.getByText('Perto de mim'));

    expect(
      await screen.findByLabelText('Sem permissão para usar sua localização.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Sem permissão')).toBeOnTheScreen();
    expect(screen.getByText('Permitir')).toBeOnTheScreen();
    expect(watchPositionAsync).not.toHaveBeenCalled();
  });

  test('CT-15: negar a permissão, com o aparelho sem permitir mais perguntar', async () => {
    const abrirConfiguracoes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    jest.mocked(requestForegroundPermissionsAsync).mockResolvedValue(permissao(false, false));
    await abrirMapa();

    await fireEvent.press(screen.getByText('Perto de mim'));

    expect(
      await screen.findByLabelText('Permita a localização nas configurações do aparelho.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Permita a localização')).toBeOnTheScreen();
    expect(abrirConfiguracoes).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Configurações'));

    expect(abrirConfiguracoes).toHaveBeenCalledTimes(1);
    abrirConfiguracoes.mockRestore();
  });

  test('CT-16: localização indisponível', async () => {
    jest.mocked(getForegroundPermissionsAsync).mockResolvedValue(permissao(true));
    // Só a primeira tentativa falha; depois, a localização do aparelho já está ligada.
    jest.mocked(watchPositionAsync).mockRejectedValueOnce(new Error('localização desligada'));
    await abrirMapa();

    const aviso = 'Localização indisponível. Confira se ela está ligada no aparelho.';
    expect(await screen.findByLabelText(aviso)).toBeOnTheScreen();
    expect(screen.getByText('Ligue a localização')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Tentar de novo'));

    expect(await screen.findByText('Ida perto')).toBeOnTheScreen();
    expect(screen.getByText('500 m')).toBeOnTheScreen();
    expect(screen.queryByLabelText(aviso)).not.toBeOnTheScreen();
  });
});

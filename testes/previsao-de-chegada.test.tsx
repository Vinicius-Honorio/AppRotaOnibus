import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { MapaScreen } from '../src/screens/MapaScreen';
import { buscarLinha } from '../src/services/linhasService';
import { buscarOnibusDaLinha } from '../src/services/onibusService';
import type { Coordenada, Linha, LinhaDetalhada, Onibus, Sentido } from '../src/types/transporte';

jest.mock('../src/services/linhasService');
jest.mock('../src/services/onibusService');

const GRAUS_POR_KM = 1 / 111.32;
const KM_ATE_A_CURVA = 3;
const KM_TOTAL = 6;
const KM_DA_PARADA = 4;

/**
 * Ponto a certa distância do início do trajeto, que segue para o norte e depois vira
 * para o leste. Com a curva, a distância pelo trajeto é maior que a em linha reta.
 */
function pontoNoKm(km: number): Coordenada {
  return {
    latitude: Math.min(km, KM_ATE_A_CURVA) * GRAUS_POR_KM,
    longitude: Math.max(km - KM_ATE_A_CURVA, 0) * GRAUS_POR_KM,
  };
}

const LINHA: Linha = {
  id: 'id-35',
  numero: '35',
  nome: 'Terminal Madureira - Terminal Alvorada',
  tipo: 'Parador',
  cor: '#4A86E8',
  corTexto: '#FFFFFF',
};

const PONTOS = [pontoNoKm(0), pontoNoKm(KM_ATE_A_CURVA), pontoNoKm(KM_TOTAL)];
const PARADAS = [
  { id: 'p1', nome: 'Primeira parada', ...pontoNoKm(0) },
  { id: 'p2', nome: 'Parada do meio', ...pontoNoKm(KM_DA_PARADA) },
  { id: 'p3', nome: 'Última parada', ...pontoNoKm(KM_TOTAL) },
];

const DETALHES: LinhaDetalhada = {
  ...LINHA,
  velocidadeMediaKmH: 20,
  trajetos: [
    { sentido: 'ida', destino: 'Terminal Alvorada', pontos: PONTOS, paradas: PARADAS },
    {
      sentido: 'volta',
      destino: 'Terminal Madureira',
      pontos: PONTOS.toReversed(),
      paradas: PARADAS.toReversed(),
    },
  ],
};

/** Ônibus que acabou de informar a posição, a certa distância do início do trajeto. */
function onibusNoKm(km: number, sentido: Sentido = 'ida'): Onibus {
  return {
    id: `${sentido}-${km}`,
    linhaId: LINHA.id,
    sentido,
    ...pontoNoKm(km),
    velocidadeKmH: 30,
    direcaoGraus: null,
    atualizadoEm: Date.now(),
  };
}

/** Abre o mapa e espera os ônibus do sentido de ida aparecerem. */
async function abrirMapa(onibus: Onibus[]) {
  jest.mocked(buscarOnibusDaLinha).mockResolvedValueOnce(onibus);
  await render(<MapaScreen linha={LINHA} aoVoltar={jest.fn()} />);

  const naIda = onibus.filter(({ sentido }) => sentido === 'ida').length;
  expect(await screen.findByLabelText(`${naIda} ônibus neste sentido`)).toBeOnTheScreen();
}

async function tocarNaParada(nome: string) {
  await fireEvent.press(await screen.findByLabelText(nome));
  expect(screen.getByLabelText(new RegExp(`^Parada escolhida: ${nome}`))).toBeOnTheScreen();
}

/** Confere o texto curto da tela e a frase completa do leitor de tela. */
function conferirPrevisao(nome: string, curto: string, completo: string) {
  const painel = within(screen.getByLabelText(`Parada escolhida: ${nome}. ${completo}`));
  expect(painel.getByText(curto)).toBeOnTheScreen();
}

beforeEach(() => {
  // O relógio parado deixa a previsão exata e permite adiantar a próxima atualização.
  jest.useFakeTimers();
  jest.mocked(buscarLinha).mockReset().mockResolvedValue(DETALHES);
  jest.mocked(buscarOnibusDaLinha).mockReset().mockRejectedValue(new Error('falha simulada'));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Previsão de chegada', () => {
  test('CT-17: ver a previsão de uma parada', async () => {
    await abrirMapa([onibusNoKm(KM_DA_PARADA - 3), onibusNoKm(KM_DA_PARADA - 2)]);

    await tocarNaParada('Parada do meio');

    conferirPrevisao('Parada do meio', '6 min', 'Próximo ônibus: cerca de 6 min');
  });

  test('CT-18: ignorar ônibus que não vão passar', async () => {
    await abrirMapa([onibusNoKm(KM_DA_PARADA + 1), onibusNoKm(KM_DA_PARADA - 2, 'volta')]);

    await tocarNaParada('Parada do meio');

    conferirPrevisao('Parada do meio', 'Nenhum a caminho', 'Nenhum ônibus a caminho agora.');
  });

  test('CT-19: ônibus chegando', async () => {
    // A 20 km/h, 250 metros levam 45 segundos.
    await abrirMapa([onibusNoKm(KM_DA_PARADA - 0.25)]);

    await tocarNaParada('Parada do meio');

    conferirPrevisao('Parada do meio', 'Chegando', 'Próximo ônibus: chegando');
  });

  test('CT-20: sem previsão possível na primeira parada', async () => {
    await abrirMapa([onibusNoKm(0)]);

    await tocarNaParada('Primeira parada');

    conferirPrevisao(
      'Primeira parada',
      'Começa aqui',
      'A linha começa aqui: sem previsão de chegada.',
    );
  });

  test('CT-20: sem previsão possível após falha ao atualizar', async () => {
    await abrirMapa([onibusNoKm(KM_DA_PARADA - 2)]);
    // A próxima atualização acontece em 10 segundos e falha.
    await act(async () => {
      await jest.advanceTimersByTimeAsync(10_000);
    });

    await tocarNaParada('Parada do meio');

    conferirPrevisao('Parada do meio', 'Sem previsão', 'Previsão indisponível agora.');
    expect(screen.queryByLabelText(/Próximo ônibus/)).not.toBeOnTheScreen();
  });
});

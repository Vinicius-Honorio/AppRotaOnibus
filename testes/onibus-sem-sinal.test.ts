import { buscarOnibusDaLinha } from '../src/services/onibusService';

// Uma gravação com um ônibus só, que informou a posição uma única vez.
jest.mock('../src/data/gravacao-brt.json', () => ({
  duracaoSegundos: 1000,
  onibus: [
    {
      id: '101',
      linhaId: 'id-35',
      posicoes: [{ t: 100, sentido: 'ida', lat: -22.9, lon: -43.3, vel: 30, dir: 90 }],
    },
  ],
}));

const ULTIMA_POSICAO_MS = 100_000;

describe('Mapa da linha', () => {
  test.each([
    { tempo: '3 minutos', segundos: 180, resultado: 'aparece', ids: ['101'] },
    { tempo: '3 minutos e 1 segundo', segundos: 181, resultado: 'não aparece', ids: [] },
  ])('CT-13: ônibus sem sinal há $tempo $resultado', async ({ segundos, ids }) => {
    const onibus = await buscarOnibusDaLinha('id-35', ULTIMA_POSICAO_MS + segundos * 1000);

    expect(onibus.map(({ id }) => id)).toEqual(ids);
  });
});

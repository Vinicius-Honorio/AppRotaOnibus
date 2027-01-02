import { fireEvent, render, screen, within } from '@testing-library/react-native';

import App from '../App';
import { listarLinhas } from '../src/services/linhasService';
import { buscarOnibusDaLinha } from '../src/services/onibusService';
import type { Linha, Onibus } from '../src/types/transporte';

jest.mock('../src/services/linhasService');
jest.mock('../src/services/onibusService');

const LINHA_10: Linha = {
  id: 'id-10',
  numero: '10',
  nome: 'Santa Cruz - Terminal Alvorada',
  tipo: 'Expresso',
  cor: '#4A86E8',
  corTexto: '#FFFFFF',
};
const LINHA_35: Linha = {
  ...LINHA_10,
  id: 'id-35',
  numero: '35',
  nome: 'Terminal Madureira - Terminal Alvorada',
  tipo: 'Parador',
};
const LINHA_60: Linha = {
  ...LINHA_10,
  id: 'id-60',
  numero: '60',
  nome: 'Terminal Deodoro - Terminal Gentileza',
};

const QUANTIDADES: Record<string, number> = { 'id-10': 4, 'id-35': 7, 'id-60': 0 };

/** Só a quantidade importa na lista; os dados de cada ônibus não aparecem nela. */
function onibusDaLinha(linhaId: string): Onibus[] {
  return Array.from({ length: QUANTIDADES[linhaId] }, (_, indice) => ({
    id: `${linhaId}-${indice}`,
    linhaId,
    sentido: 'ida',
    latitude: -22.9,
    longitude: -43.3,
    velocidadeKmH: 30,
    direcaoGraus: null,
    atualizadoEm: 0,
  }));
}

/** Números das linhas na tela, de cima para baixo. */
function numerosNaTela() {
  return screen.queryAllByText(/^(10|35|60)$/).map((item) => item.props.children);
}

/** O cartão da linha, achado pelo texto completo que o leitor de tela recebe. */
function cartao(descricao: string) {
  return within(screen.getByLabelText(descricao));
}

async function buscar(texto: string) {
  await fireEvent.changeText(screen.getByLabelText('Buscar linha por número ou nome'), texto);
}

beforeEach(() => {
  jest.mocked(listarLinhas).mockReset().mockResolvedValue([LINHA_10, LINHA_35, LINHA_60]);
  jest
    .mocked(buscarOnibusDaLinha)
    .mockReset()
    .mockImplementation(async (linhaId) => onibusDaLinha(linhaId));
});

describe('Lista de linhas', () => {
  test('CT-01: ver as linhas disponíveis', async () => {
    await render(<App />);

    expect(await screen.findByText(LINHA_10.nome)).toBeOnTheScreen();
    expect(screen.getByText(LINHA_35.nome)).toBeOnTheScreen();
    expect(screen.getByText(LINHA_60.nome)).toBeOnTheScreen();
    expect(numerosNaTela()).toEqual(['10', '35', '60']);

    const cartoes = [
      { linha: LINHA_10, quantidade: '4' },
      { linha: LINHA_35, quantidade: '7' },
      { linha: LINHA_60, quantidade: '0' },
    ];
    for (const { linha, quantidade } of cartoes) {
      const { getByText, getByTestId } = cartao(
        `Linha ${linha.numero}, ${linha.nome}, ${linha.tipo}, ${quantidade} ônibus agora`,
      );
      expect(getByText(linha.tipo)).toBeOnTheScreen();
      expect(getByTestId('icone-onibus')).toBeOnTheScreen();
      expect(getByText(quantidade)).toBeOnTheScreen();
    }
  });

  test.each([
    { busca: '35', linhas: ['35'] },
    { busca: 'GENTILEZA', linhas: ['60'] },
    { busca: 'alvorada', linhas: ['10', '35'] },
    { busca: 'términal 60', linhas: ['60'] },
  ])('CT-02: buscar por "$busca"', async ({ busca, linhas }) => {
    await render(<App />);
    await screen.findByText(LINHA_10.nome);

    await buscar(busca);

    expect(numerosNaTela()).toEqual(linhas);
  });

  test('CT-03: busca sem resultado', async () => {
    await render(<App />);
    await screen.findByText(LINHA_10.nome);

    await buscar('999');

    expect(numerosNaTela()).toEqual([]);
    expect(screen.getByText('Nenhuma linha')).toBeOnTheScreen();
    const aviso = screen.getByLabelText('Nenhuma linha encontrada para “999”.');
    expect(within(aviso).getByTestId('icone-buscar')).toBeOnTheScreen();
  });

  test('CT-04: falha ao carregar as linhas', async () => {
    jest.mocked(listarLinhas).mockRejectedValueOnce(new Error('falha simulada'));
    await render(<App />);

    expect(await screen.findByText('Não foi possível carregar as linhas.')).toBeOnTheScreen();
    expect(numerosNaTela()).toEqual([]);

    await fireEvent.press(screen.getByText('Tentar de novo'));

    expect(await screen.findByText(LINHA_10.nome)).toBeOnTheScreen();
    expect(numerosNaTela()).toEqual(['10', '35', '60']);
    expect(screen.queryByText('Não foi possível carregar as linhas.')).not.toBeOnTheScreen();
  });

  test('CT-05: falha só na contagem de ônibus', async () => {
    jest.mocked(buscarOnibusDaLinha).mockImplementation(async (linhaId) => {
      if (linhaId === LINHA_35.id) throw new Error('falha simulada');
      return onibusDaLinha(linhaId);
    });
    await render(<App />);

    expect(await screen.findByText(LINHA_35.nome)).toBeOnTheScreen();
    const semQuantidade = cartao(`Linha 35, ${LINHA_35.nome}, Parador`);
    expect(semQuantidade.queryByTestId('icone-onibus')).not.toBeOnTheScreen();
    expect(semQuantidade.getAllByText(/^\d+$/)).toHaveLength(1);
    expect(
      cartao(`Linha 10, ${LINHA_10.nome}, Expresso, 4 ônibus agora`).getByText('4'),
    ).toBeOnTheScreen();
    expect(
      cartao(`Linha 60, ${LINHA_60.nome}, Expresso, 0 ônibus agora`).getByText('0'),
    ).toBeOnTheScreen();
  });
});

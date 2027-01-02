import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import App from '../App';

// Aqui vale o serviço de verdade, com o armazenamento simulado.
jest.unmock('../src/services/passoAPassoService');

const NOME_DA_LINHA = 'Santa Cruz - Terminal Alvorada';
const TITULOS = ['Sua linha', 'No mapa', 'Quanto falta', 'Favorita'];

async function tocar(texto: string) {
  await fireEvent.press(screen.getByText(texto));
}

async function esperarLista() {
  expect(await screen.findByText(NOME_DA_LINHA)).toBeOnTheScreen();
  expect(screen.queryByText('Pular')).not.toBeOnTheScreen();
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Passo a passo', () => {
  test('CT-30: ver o passo a passo na primeira abertura', async () => {
    const tela = await render(<App />);

    for (const [indice, titulo] of TITULOS.entries()) {
      expect(await screen.findByText(titulo)).toBeOnTheScreen();
      // O leitor de tela recebe a explicação completa, e não só o título.
      expect(
        screen.getByLabelText(new RegExp(`^Passo ${indice + 1} de 4\\. ${titulo}\\. .{20,}`)),
      ).toBeOnTheScreen();
      expect(screen.queryByText(NOME_DA_LINHA)).not.toBeOnTheScreen();
      await tocar(indice < TITULOS.length - 1 ? 'Próximo' : 'Começar');
    }
    await esperarLista();

    await tela.unmount();
    await render(<App />);
    await esperarLista();
  });

  test('CT-31: pular o passo a passo', async () => {
    const tela = await render(<App />);
    await screen.findByText('Sua linha');

    await tocar('Pular');
    await esperarLista();

    await tela.unmount();
    await render(<App />);
    await esperarLista();
  });

  test('CT-32: voltar um passo', async () => {
    const ouvir = jest.spyOn(BackHandler, 'addEventListener');
    async function voltarNoAndroid() {
      const aoVoltar = ouvir.mock.calls.findLast(([evento]) => evento === 'hardwareBackPress')?.[1];
      let tratado: boolean | null | undefined;
      await act(async () => {
        tratado = aoVoltar?.({} as never);
      });
      // Sem o verdadeiro, o Android também fecharia o app.
      expect(tratado).toBe(true);
    }

    await render(<App />);
    await screen.findByText('Sua linha');
    expect(screen.queryByLabelText('Passo anterior')).not.toBeOnTheScreen();

    await tocar('Próximo');
    await fireEvent.press(screen.getByLabelText('Passo anterior'));
    expect(screen.getByText('Sua linha')).toBeOnTheScreen();

    await tocar('Próximo');
    expect(screen.getByText('No mapa')).toBeOnTheScreen();
    await voltarNoAndroid();
    expect(screen.getByText('Sua linha')).toBeOnTheScreen();

    await voltarNoAndroid();
    await esperarLista();
  });

  test('CT-33: rever o passo a passo pela ajuda', async () => {
    await AsyncStorage.setItem('passo-a-passo-visto', 'sim');
    await render(<App />);
    await esperarLista();

    await fireEvent.press(screen.getByLabelText('Ajuda'));
    expect(screen.getByText('Sua linha')).toBeOnTheScreen();

    await tocar('Pular');
    await esperarLista();
  });

  test('CT-34: falha ao ler ou salvar que já viu', async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('falha simulada'));
    const tela = await render(<App />);
    await esperarLista();
    await tela.unmount();

    await render(<App />);
    await screen.findByText('Sua linha');
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('falha simulada'));
    await tocar('Pular');
    await esperarLista();
  });
});

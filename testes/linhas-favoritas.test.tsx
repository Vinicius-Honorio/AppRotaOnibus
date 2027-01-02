import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import App from '../App';

const AVISO_DE_FALHA = 'Não foi possível salvar suas favoritas neste aparelho.';

/** Abre o app com as linhas da simulação: 10, 35 e 60, nessa ordem. */
async function abrirApp() {
  const tela = await render(<App />);
  await screen.findByText('Santa Cruz - Terminal Alvorada');
  return tela;
}

/** Números das linhas na tela, de cima para baixo. */
function numerosNaTela() {
  return screen
    .getAllByLabelText(/^Linha \d+ favorita$/)
    .map((item) => item.props.accessibilityLabel.split(' ')[1]);
}

function estrela(numero: string) {
  return screen.getByLabelText(`Linha ${numero} favorita`);
}

/** Confere o desenho e também o estado que o leitor de tela anuncia. */
function conferirEstrela(numero: string, marcada: boolean) {
  const botao = estrela(numero);
  expect(
    within(botao).getByTestId(marcada ? 'icone-estrela-marcada' : 'icone-estrela'),
  ).toBeOnTheScreen();
  if (marcada) expect(botao).toBeSelected();
  else expect(botao).not.toBeSelected();
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Linhas favoritas', () => {
  test('CT-06: marcar e desmarcar uma favorita', async () => {
    await abrirApp();
    expect(numerosNaTela()).toEqual(['10', '35', '60']);
    conferirEstrela('60', false);

    await fireEvent.press(estrela('60'));

    expect(numerosNaTela()).toEqual(['60', '10', '35']);
    conferirEstrela('60', true);

    await fireEvent.press(estrela('60'));

    expect(numerosNaTela()).toEqual(['10', '35', '60']);
    conferirEstrela('60', false);
  });

  test('CT-07: favoritas continuam salvas', async () => {
    const tela = await abrirApp();
    await fireEvent.press(estrela('60'));
    await tela.unmount();

    await abrirApp();

    await waitFor(() => expect(numerosNaTela()).toEqual(['60', '10', '35']));
    conferirEstrela('60', true);
    conferirEstrela('10', false);
  });

  test('CT-08: falha ao salvar a favorita', async () => {
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('falha simulada'));
    await abrirApp();
    expect(screen.queryByText(AVISO_DE_FALHA)).not.toBeOnTheScreen();

    await fireEvent.press(estrela('60'));

    expect(await screen.findByText(AVISO_DE_FALHA)).toBeOnTheScreen();
  });
});

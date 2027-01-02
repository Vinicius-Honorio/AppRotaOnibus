import { fireEvent, render, screen } from '@testing-library/react-native';

import { Carregando } from '../src/components/Carregando';
import { FaixaAviso } from '../src/components/FaixaAviso';
import { MensagemErro } from '../src/components/MensagemErro';

// As imagens ajudam quem lê pouco; o texto continua ali para quem lê e para o leitor de tela.

test('o carregamento mostra o ônibus e o texto', async () => {
  await render(<Carregando texto="Carregando linhas…" />);

  expect(screen.getByTestId('icone-onibus')).toBeOnTheScreen();
  expect(screen.getByText('Carregando linhas…')).toBeOnTheScreen();
});

test('o aviso mostra o alerta, ou o ícone escolhido, e o texto', async () => {
  const { rerender } = await render(<FaixaAviso texto="Algo falhou." />);
  expect(screen.getByTestId('icone-alerta')).toBeOnTheScreen();
  expect(screen.getByText('Algo falhou.')).toBeOnTheScreen();

  await rerender(<FaixaAviso texto="Sem conexão." icone="sem-internet" />);
  expect(screen.getByTestId('icone-sem-internet')).toBeOnTheScreen();
  expect(screen.queryByTestId('icone-alerta')).not.toBeOnTheScreen();
});

test('o erro mostra as imagens e o botão com nome para o leitor de tela', async () => {
  const aoTocar = jest.fn();
  await render(
    <MensagemErro mensagem="Não carregou." textoBotao="Tentar de novo" aoTocar={aoTocar} />,
  );

  expect(screen.getByTestId('icone-alerta')).toBeOnTheScreen();
  expect(screen.getByTestId('icone-tentar')).toBeOnTheScreen();
  expect(screen.getByRole('alert')).toHaveTextContent('Não carregou.');

  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(aoTocar).toHaveBeenCalledTimes(1);
});

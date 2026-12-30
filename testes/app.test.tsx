import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '../App';

// Confere só a base: que o app e as partes simuladas funcionam no ambiente de testes.
// Os casos de docs/casos-de-teste.md ficam em arquivos próprios.
test('o app abre a lista e o mapa de uma linha', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByText('Santa Cruz - Terminal Alvorada'));

  expect(await screen.findByTestId('mapa')).toBeOnTheScreen();
  expect(screen.getAllByTestId('marcador').length).toBeGreaterThan(0);
});

# App Rota de Ônibus

Aplicativo de celular para escolher uma linha de ônibus e ver no mapa a rota e onde o ônibus está.

Este repositório contém só o front-end (React Native). O back-end ficará em outro repositório.

Nesta fase, a localização é simulada com base em posições do BRT do Rio de Janeiro.

## Segurança

- Nenhuma chave de API, senha ou credencial entra no repositório, nem como exemplo.
- Arquivos `.env` ficam só na máquina de cada pessoa e são ignorados pelo Git.
- Tudo que vai dentro do app pode ser extraído dele, inclusive variáveis `EXPO_PUBLIC_*`. Segredos ficam somente no back-end.

## Fluxo de trabalho

Cada feature é feita em uma branch própria (`feature/nome`), criada a partir da `main`.

## Como rodar

1. Instale as dependências: `npm install`
2. Inicie o projeto: `npm start`
3. No Android, abra o app Expo Go e leia o QR code. O celular e o computador precisam estar na mesma rede Wi-Fi.

Verificações: `npm run typecheck`, `npm run lint` e `npm test`. O GitHub Actions roda as três em cada PR.

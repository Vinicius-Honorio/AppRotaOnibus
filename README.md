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
2. Ligue um celular Android por USB, com a depuração USB ativada.
3. Instale e abra o app no celular: `npm run android`

O app não abre no Expo Go, porque o mapa usa código nativo. O passo 3 precisa do JDK 17 e do Android SDK, com `JAVA_HOME` e `ANDROID_HOME` definidos. Depois da primeira vez, basta `npm start`, a não ser que mudem as dependências nativas ou o `app.json`.

Verificações: `npm run typecheck`, `npm run lint` e `npm test`. O GitHub Actions roda as três em cada PR.

## Mapa

O mapa usa o [MapLibre](https://maplibre.org/) com o [OpenFreeMap](https://openfreemap.org/), que não exige chave. O crédito ao OpenFreeMap, ao OpenMapTiles e ao OpenStreetMap precisa continuar visível na tela.

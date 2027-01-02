import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE = 'passo-a-passo-visto';

/** Se a pessoa já terminou ou pulou o passo a passo neste aparelho. */
export async function passoAPassoJaVisto() {
  return (await AsyncStorage.getItem(CHAVE)) !== null;
}

export async function marcarPassoAPassoComoVisto() {
  await AsyncStorage.setItem(CHAVE, 'sim');
}

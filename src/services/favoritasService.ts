import AsyncStorage from '@react-native-async-storage/async-storage';

const CHAVE = 'linhas-favoritas';

/** Ids das linhas favoritas, guardados só neste aparelho. */
export async function listarFavoritas(): Promise<string[]> {
  const salvo = await AsyncStorage.getItem(CHAVE);
  if (!salvo) return [];

  const ids: unknown = JSON.parse(salvo);
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
}

export async function salvarFavoritas(ids: string[]) {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(ids));
}

import { useNetworkState } from 'expo-network';

/** Verdadeiro só quando o aparelho confirma que está sem internet. */
export function useSemConexao() {
  const { isConnected, isInternetReachable } = useNetworkState();
  return isConnected === false || isInternetReachable === false;
}

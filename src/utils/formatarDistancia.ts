/** Transforma metros em um texto como 350 m ou 2,4 km. */
export function formatarDistancia(metros: number) {
  const arredondado = Math.round(metros / 10) * 10;
  if (arredondado < 1000) return `${arredondado} m`;
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
}

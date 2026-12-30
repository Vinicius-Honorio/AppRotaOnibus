/** Transforma milissegundos em um horário como 14:32:10. */
export function formatarHorario(momento: number) {
  const data = new Date(momento);
  return [data.getHours(), data.getMinutes(), data.getSeconds()]
    .map((parte) => String(parte).padStart(2, '0'))
    .join(':');
}

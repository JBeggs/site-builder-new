/** South African rand display: space as thousands separator (e.g. R1 298). */
export function formatZarAmount(zar: number): string {
  const rounded = Math.round(zar);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  const withSpaces = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}R${withSpaces}`;
}
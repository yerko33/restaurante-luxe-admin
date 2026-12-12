/**
 * Computes a descriptive hospitality zone name from floor-plan percentage coordinates (0-100).
 */
export function getZoneLabelFromCoords(x: number, y: number): string {
  const vertical = y < 33 ? 'norte' : y > 67 ? 'sur' : 'centro';
  const horizontal = x < 33 ? 'oeste' : x > 67 ? 'este' : 'centro';

  if (vertical === 'centro' && horizontal === 'centro') {
    return 'Centro del Ambiente';
  }
  if (vertical === 'norte' && horizontal === 'oeste') return 'Esquina Noroeste';
  if (vertical === 'norte' && horizontal === 'este') return 'Esquina Noreste';
  if (vertical === 'sur' && horizontal === 'oeste') return 'Esquina Suroeste';
  if (vertical === 'sur' && horizontal === 'este') return 'Esquina Sureste';
  if (vertical === 'norte') return 'Sector Norte';
  if (vertical === 'sur') return 'Sector Sur';
  if (horizontal === 'oeste') return 'Sector Oeste';
  return 'Sector Este';
}

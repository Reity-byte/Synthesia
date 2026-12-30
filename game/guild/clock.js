/** Minuty dne jako hodiny: 845 → 14:05. */
export const clock = minutes => `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

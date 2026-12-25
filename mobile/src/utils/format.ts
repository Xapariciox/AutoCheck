/** 124500 -> "124.500 km", sin que "km" caiga solo a otra linea. A mano, porque Intl no siempre trae español en Android. */
export const formatThousands = (value: number) =>
  Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const formatKm = (value: number) => `${formatThousands(value)}\u00a0km`;

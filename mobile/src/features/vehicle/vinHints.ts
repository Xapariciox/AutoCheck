/**
 * Lo que se puede saber del coche sin preguntar a nadie: ni el bastidor ni la matricula salen
 * del movil. Son sugerencias: el usuario siempre puede cambiarlas.
 *
 * El combustible NO sale de aqui: cada marca lo escribe a su manera y muchas no lo ponen.
 */

/** Tres primeros caracteres del bastidor. Fuente: Wikibooks, "World Manufacturer Identifier". */
const BRANDS: Record<string, string> = {
  'Alfa Romeo': 'ZAR ZAS',
  Audi: 'WAU WA1 WUA TRU',
  BMW: 'WBA WBS WBX WBY WB5',
  BYD: 'LC0',
  Citroën: 'VF7 VR7 VS7',
  Dacia: 'UU1',
  DS: 'VR1',
  Fiat: 'ZFA ZFB VXF',
  Ford: 'WF0 VS6 NM0',
  Honda: 'SHH SHS JHM',
  Hyundai: 'TMA TMC NLH MAL KMH',
  Jaguar: 'SAJ SAD',
  Jeep: 'ZAC',
  Kia: 'U5Y U6Y KNA KNE',
  Lancia: 'ZLA',
  'Land Rover': 'SAL',
  Lexus: 'JTH JTJ',
  Mazda: 'JMZ',
  'Mercedes-Benz': 'WDB WDC WDD W1K W1N',
  MG: 'LSJ SDP',
  Mini: 'WMW WMZ',
  Mitsubishi: 'JMB MMC',
  Nissan: 'SJN VSK JN1',
  Opel: 'W0L W0V VXK VSX',
  Peugeot: 'VF3 VR3 VS8',
  Polestar: 'YSM LPS',
  Porsche: 'WP0 WP1',
  Renault: 'VF1 VS5',
  SEAT: 'VSS',
  Škoda: 'TMB',
  Smart: 'WME',
  Subaru: 'JF1',
  Suzuki: 'TSM JSA',
  Tesla: 'XP7 LRW',
  Toyota: 'YAR SB1 VNK NMT TW1 JTD JTM',
  Volkswagen: 'WVW WVG',
  Volvo: 'YV1 YV4',
};
const BRAND_BY_CODE = new Map(
  Object.entries(BRANDS).flatMap(([brand, codes]) =>
    codes.split(' ').map((code) => [code, brand] as const)
  )
);

/** Grupo Volkswagen: el decimo caracter es el año de modelo. Otras marcas europeas no lo usan. */
const WRITES_YEAR = new Set(['Audi', 'Porsche', 'SEAT', 'Škoda', 'Volkswagen']);
const YEAR_CODES = 'ABCDEFGHJKLMNPRSTVWXY123456789'; // Desde 1980; se repite cada 30 años

/** Primeras letras de cada enero, desde 2000. SUPUESTO: tabla orientativa; añadir una cada año. */
const FIRST_LETTERS =
  'BBB BFJ BSL CDV CRV DFZ DVW FKY FZR GKS GTC HBP HJC HNT HVN JCK JLN JWN KHG KTJ LFH LML LWD MDS MNC MYF NKH'.split(
    ' '
  );

const yearFromVin = (vin: string, thisYear: number) => {
  const position = YEAR_CODES.indexOf(vin[9]);
  if (position < 0) return null;
  const recent = 2010 + position;
  return recent <= thisYear + 1 ? recent : recent - 30;
};

const yearFromPlate = (plate: string, thisYear: number) => {
  const letters = /^\d{4}-([A-Z]{3})$/.exec(plate)?.[1];
  if (!letters) return null;
  const index = FIRST_LETTERS.findLastIndex((first) => first <= letters);
  const isLast = index === FIRST_LETTERS.length - 1;
  // Pasado el ultimo año de la tabla no se sabe si es de ese o de uno posterior
  if (index < 0 || (isLast && thisYear > 2000 + index)) return null;
  return 2000 + index;
};

export function vehicleHints(
  vin: string,
  plate: string,
  thisYear = new Date().getFullYear()
) {
  const brand =
    vin.length === 17 ? (BRAND_BY_CODE.get(vin.slice(0, 3)) ?? null) : null;
  const year =
    (brand && WRITES_YEAR.has(brand) ? yearFromVin(vin, thisYear) : null) ??
    yearFromPlate(plate, thisYear);
  return { brand, year: year === null ? null : String(year) };
}

import { z } from 'zod';
import { es } from '../../i18n/es';

const t = es.vehicle.errors;
const POWERTRAINS = ['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC'] as const;

/** Mayusculas y guion puesto solo: "1234bcd" -> "1234-BCD". */
export const maskPlate = (text: string) => {
  const clean = text
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 7);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
};
export const maskVin = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 17);
export const onlyDigits = (text: string) => text.replace(/\D/g, '');
/** Km con puntos segun se escribe: "124500" -> "124.500". */
export const maskKm = (text: string) =>
  onlyDigits(text)
    .slice(0, 7)
    .replace(/^0+(?=\d)/, '')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const kmValue = (text: string) => Number(onlyDigits(text));

export const kmField = z.string().min(1, t.km);

export const vehicleSchema = z
  .object({
    ownership: z.enum(['OWN', 'THIRD_PARTY']),
    ownerName: z.string().trim(),
    ownerRelation: z
      .enum(['FAMILY', 'PARTNER', 'CLIENT', 'COMPANY', 'OTHER'])
      .nullable(),
    // Sin vocales, ni Ñ ni Q: asi son las matriculas españolas actuales
    plate: z.string().regex(/^\d{4}-[BCDFGHJKLMNPRSTVWXYZ]{3}$/, t.plate),
    // Los bastidores no usan I, O ni Q para no confundirlas con 1 y 0
    vin: z.string().regex(/^[0-9A-HJ-NPR-Z]{17}$/, t.vin),
    powertrain: z.enum(POWERTRAINS, t.powertrain),
    brand: z.string().trim().min(1, t.brand),
    model: z.string().trim().min(1, t.model),
    year: z
      .string()
      .refine(
        (year) =>
          Number(year) >= 1980 && Number(year) <= new Date().getFullYear() + 1,
        t.year
      ),
    segment: z.enum(['COMPACT', 'SEDAN', 'SUV', 'CITY']).nullable(),
  })
  .refine((data) => data.ownership === 'OWN' || data.ownerName.length >= 2, {
    path: ['ownerName'],
    message: t.ownerName,
  });

export type VehicleForm = z.infer<typeof vehicleSchema>;

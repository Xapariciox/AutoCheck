import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { es } from '../i18n/es';
import { toApiError } from './errors';

const byCode: Record<string, string> = es.apiErrors;

/** Pasa el codigo del servidor a una frase para el usuario. */
export const codeText = (code: string) => byCode[code] ?? es.apiErrors.UNKNOWN;

export const errorText = (error: unknown) => {
  const { code, status } = toApiError(error);
  return (
    byCode[code] ??
    (status === 404 ? es.apiErrors.NOT_FOUND : es.apiErrors.UNKNOWN)
  );
};

/**
 * Reparte los errores del servidor: los de un campo van junto a ese campo; si el
 * campo no esta en el formulario o es un error general, devuelve el texto del aviso.
 */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  known: readonly FieldPath<T>[]
): string | null {
  const { fields } = toApiError(error);
  const matched = known.filter((name) => fields[name]);
  matched.forEach((name) =>
    setError(name, { message: codeText(fields[name]) })
  );
  return matched.length > 0 ? null : errorText(error);
}

/** El error de un campo suelto, para pantallas pequeñas que no usan React Hook Form. */
export function fieldText(error: unknown, name: string) {
  const code = toApiError(error).fields[name];
  return code ? codeText(code) : undefined;
}

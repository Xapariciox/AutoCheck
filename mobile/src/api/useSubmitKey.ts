import { useRef } from 'react';
import { newIdempotencyKey } from './idempotency';

/**
 * Da la misma clave mientras se reintente lo mismo y una nueva si el usuario cambia algo.
 * Asi un doble toque o un reintento no guarda dos veces.
 */
export function useSubmitKey() {
  const last = useRef({ content: '', key: '' });
  return (body: unknown) => {
    const content = JSON.stringify(body);
    if (last.current.content !== content)
      last.current = { content, key: newIdempotencyKey() };
    return last.current.key;
  };
}

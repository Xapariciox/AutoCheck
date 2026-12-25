/**
 * Clave para que un reintento no guarde dos veces lo mismo. Se pide una por intento
 * de guardar (no por pulsacion) y se repite tal cual al reenviar.
 * Math.random basta: solo distingue guardados del mismo usuario, no protege nada.
 */
export const newIdempotencyKey = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  );

export const withIdempotency = (key: string) => ({
  headers: { 'Idempotency-Key': key },
});

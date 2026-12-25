# Contrato de API · AutoCheck (front ↔ back)

Versión 2 · 25/12/2026 · Resumen y preguntas en [CAMBIOS_BACKEND.md](CAMBIOS_BACKEND.md) · Lo escribe el front para diseñar el back con él. **Es una base para hablar, no está acordado.**

Cada punto lleva su marca:

- **[D] Decidido:** está en la entrega oficial, el README o Trello. Se cita la tarjeta.
- **«Guía»** es el documento de diseño del equipo (`recomendaciones.md`), y **«Penpot»**, los dibujos de las pantallas.
- **[L] Lo ha dicho Luaz** el 25/12.
- **[S] Supuesto:** el front avanza así, pero nadie lo ha confirmado.
- **[P] Propuesto por el front:** hace falta y no está escrito en ningún sitio.

**Qué cambia de la versión 1:** motor caliente por punto y no por inspección entera; lectura de kilómetros con fecha y comparación; clave para no duplicar al reintentar; el QR devuelve km y fechas; el usuario no marca «fallo»; los 5 caracteres del bastidor son los primeros.

## 1. Lo que hay que decidir juntos

Ordenado por lo que más cambia el back.

| # | Decisión | Qué supone el front mientras tanto |
|---|---|---|
| 1 | Qué se firma si el PDF se hace en el móvil | El servidor firma **los datos del historial**, no el archivo, y devuelve número de informe, firma y dirección del QR. **La firma no detecta un PDF retocado**: para eso la página del QR enseña fecha, km y tipo de cada registro, y quien lo lee los compara con el papel. La clave HMAC nunca va en la app |
| 2 | Qué se borra al eliminar un coche o la cuenta, si el historial no admite `DELETE` | `DELETE` responde 204 y el coche deja de salir. Lo que pase dentro lo decide el back |
| 3 | **Cambia T-27:** el motor caliente se comprueba por punto. En la preventiva solo frena el refrigerante; hoy T-27 rechaza todos los líquidos | Ver «Motor caliente» en el apartado 5 |
| 4 | **Cambia T-27:** «Soy mecánico» existe [L], con dos confirmaciones en la app | Se envía `mechanicOverride: true` y el servidor lo deja registrado |
| 5 | **Cambia T-29:** no hay resultado «Fallo» [L]. El color de cada pieza sale del cálculo | El usuario solo marca `OK` o `LOW` (nivel bajo) |
| 6 | T-13 pide bastidor único en el sistema; con 5 caracteres es imposible | Solo se comprueba que la matrícula no se repita en el mismo usuario |
| 7 | Mantenimiento por marca y por motor, los dos [L]. Falta de dónde salen los datos por marca | `HealthItem.source` dice si el intervalo es de la marca, del motor o del usuario |
| 8 | Reintentos sin duplicar, para poder guardar sin conexión | Cabecera `Idempotency-Key` (apartado 3) |

## 2. Lo que NO sale del móvil

| Dato | Marca |
|---|---|
| Fotos de facturas, PDF de ITV y de seguro | [D] entrega oficial 3.3, T-34.1 |
| Bastidor completo | [L] |
| El PDF del Pasaporte ya hecho | [L] se genera en el móvil |
| Nombre del propietario y relación, en coches de terceros | [L] |

De una factura solo viaja su huella SHA-256 (T-34.1) [D]. Si se cambia o se pierde el móvil, todo lo de esta tabla se pierde [L].

## 3. Reglas comunes

- Base: `/api/v1`. JSON en UTF-8 [D].
- Sesión: `Authorization: Bearer <accessToken>`. Acceso 15 min, refresco 7 días y rotación al refrescar [D] T-08.1, T-08.2.
- Públicas: `/auth/**`, `/public/**`, Swagger y `/actuator/health` [D].
- Fechas `YYYY-MM-DD`; fechas con hora en ISO 8601 UTC. Kilómetros enteros. Importes en céntimos, enteros [P].
- Códigos en inglés y mayúsculas; los textos que ve el usuario los pone la app [P].
- **El semáforo, los porcentajes, las fechas previstas y la firma los calcula siempre el servidor** [D]. La app no recalcula nada.

**Reintentos y guardado sin conexión** [P]. Luaz pide que se pueda guardar sin internet [L], así que la app reenvía lo pendiente al volver la conexión. Si el servidor guardó pero la respuesta se perdió, el reenvío duplicaría el registro, y del Historial no se puede borrar.

- Los `POST` que crean algo (coche, kilómetros, historial, inspección e informe) llevan la cabecera `Idempotency-Key`, un UUID por intento de guardar. Al reintentar se repite la misma.
- Misma clave y mismo usuario: el servidor devuelve la primera respuesta, sin crear nada.
- Misma clave con otro contenido: 422 `IDEMPOTENCY_KEY_REUSED`.
- Solo se recuerdan las respuestas correctas (2xx). Un 409 `ENGINE_HOT` no se guarda: al reintentar más tarde con la misma clave hay que volver a comprobarlo.
- El servidor las guarda al menos 30 días, porque el móvil puede tardar en volver a tener red.
- Si al enviar lo pendiente responde 422 o 409, la app avisa y deja corregirlo; no lo descarta.

**Error** — formato común [D] T-08; los campos concretos son [P]:

```json
{
  "status": 422,
  "code": "ODOMETER_LOWER_THAN_LAST",
  "message": "texto para desarrollo, no se enseña",
  "fields": { "km": "ODOMETER_LOWER_THAN_LAST" },
  "details": { "lastKm": 124500 }
}
```

| Estado | Cuándo | Qué hace la app |
|---|---|---|
| 400 | JSON o formato mal | Error general |
| 401 | Token caducado o ausente | Refresca y repite una vez; si falla, cierra sesión |
| 403 / 404 | El coche no es suyo o no existe | «No encontrado». Mejor 404 en los dos casos, para no revelar que existe [P] |
| 409 | Choca con algo: correo, matrícula, motor caliente o viaje bloqueado | Mensaje según `code` |
| 422 | Dato bien escrito pero no válido | Error junto al campo de `fields` |
| 429 | Demasiados intentos | «Espera un momento» [P] |
| 5xx o sin red | — | Último estado guardado y aviso |

## 4. Tipos

```ts
type Powertrain = 'GASOLINE' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';      // [D]
type UsageProfile = 'URBAN' | 'MIXED' | 'INTENSIVE';                  // [D] 20, 35 y 70 km/día
type Status = 'PENDING' | 'OK' | 'WARNING' | 'CRITICAL';              // [D] guía. PENDING = «sin calibrar», no es un cuarto color
type Ownership = 'OWN' | 'THIRD_PARTY';                               // [D] guía
type DeadlineType = 'ITV' | 'INSURANCE';                              // [D]
type TripLoad = 'LIGHT' | 'FULL';                                     // [S] 2 como en Penpot; T-30 pide 3
type StepResult = 'OK' | 'LOW';                                       // [L] sin «Fallo»; T-29 lo pedía
type ServiceAction = 'REPLACE' | 'REFILL';                            // [D] guía
type ServiceOrigin = 'SELF' | 'WORKSHOP';                             // [D] guía

interface User { id: string; name: string; email: string; authProvider: 'LOCAL' | 'GOOGLE' }

interface Session { accessToken: string; refreshToken: string; user: User }

interface Vehicle {
  id: string;
  plate: string;            // "1234-BCD"
  vinFragment: string;      // los 5 primeros caracteres [L]
  brand: string; model: string; year: number;
  powertrain: Powertrain;
  ownership: Ownership;
  purchaseDate: string | null;
}

interface OdometerEstimate {
  km: number;               // estimados hoy
  dailyAverage: number;
  lastReadingKm: number; lastReadingAt: string;
  nextCheckAt: string;      // próxima confirmación, 15-20 días
}

/** Lo que se ha andado de verdad desde la lectura anterior, frente a lo previsto. */
interface OdometerReadingResult {
  estimate: OdometerEstimate;   // ya ajustada con la lectura nueva (RN-05)
  comparison: {                 // null en la primera lectura
    drivenKm: number; days: number;
    realDailyAverage: number;
    expectedKm: number;         // lo que se había estimado para hoy
    differenceKm: number;       // real menos previsto; puede ser negativo
  } | null;
}

interface VehicleStatus {
  status: Status;           // el peor de todos
  needsOdometer: boolean;   // Inicio: primeros pasos
  needsInitialReview: boolean; // Inicio: revisión pendiente
  odometer: OdometerEstimate | null;
  mostUrgent: HealthItem | null;
  deadlines: LegalDeadline[];
  criticalItems: number;    // piezas en rojo, para el aviso de Inicio
  tripModeAllowed: boolean; // false en rojo
}

interface HealthItem {
  code: string;             // "ENGINE_OIL"
  source: 'BRAND' | 'ENGINE' | 'USER'; // de dónde sale el intervalo [P]
  status: Status;
  consumption: number | null;   // 0 a 1 o más; null si falta el dato
  remainingKm: number | null; remainingDays: number | null;
  nextChangeKm: number | null; nextChangeDate: string | null;
  lastChangeKm: number | null; lastChangeDate: string | null;
  intervalKm: number | null; intervalMonths: number | null; // null los dos: «según fabricante»
}

interface LegalDeadline { type: DeadlineType; dueDate: string; status: Status; daysLeft: number }

interface ServiceRecord {
  id: string;
  kind: 'MAINTENANCE' | 'ITV' | 'TRIP_CERTIFICATE';
  date: string; km: number;
  origin: ServiceOrigin; workshop: string | null; notes: string | null;
  costCents: number | null;
  items: { code: string; action: ServiceAction; quantity: number | null }[];
  invoiceHash: string | null;     // SHA-256 en hexadecimal
  hash: string;                   // eslabón de la cadena
  voidedRecordId: string | null;  // este registro corrige a otro
  voidedByRecordId: string | null;
}
```

## 5. Pantalla por pantalla

### Acceso

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Login | `POST /auth/login` [D] T-08.1 | `{email, password}` | `Session` | 401 `BAD_CREDENTIALS`, sin decir si el correo existe |
| Login con Google | `POST /auth/oauth/google` [D] T-12 | `{idToken}` | `Session` | 401 `INVALID_ID_TOKEN` |
| Registro | `POST /auth/register` [D] T-08 | `{name, email, password, gdprConsent: true}` | 201 `Session` [P] | 409 `EMAIL_TAKEN`; 422 `WEAK_PASSWORD`, `CONSENT_REQUIRED` |
| Recuperar | `POST /auth/forgot-password` [D] T-10 | `{email}` | 202 siempre igual | — |
| Nueva contraseña | `POST /auth/reset-password` [D] T-10 | `{token, newPassword}` | 204 | 422 `TOKEN_INVALID_OR_EXPIRED`, `WEAK_PASSWORD` |
| (automática) | `POST /auth/refresh` [D] T-08.2 | `{refreshToken}` | `{accessToken, refreshToken}` | 401: cierra sesión |
| Cerrar sesión | `POST /auth/logout` [P]; T-40 pide revocar el refresco | `{refreshToken}` | 204 | — |
| Al abrir | `GET /me` [D] | — | `User` | 401 |

Contraseña: 8 o más caracteres, 1 número y 1 mayúscula [D]. El enlace del correo debe abrir la app: `autocheck://reset-password?token=…` [P].

### Coche y kilómetros

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Inicio, Perfil, selector | `GET /vehicles` [D] T-13 | — | `Vehicle[]` | — |
| Añadir vehículo | `POST /vehicles` [D] T-13 | `Vehicle` sin `id` | 201 `Vehicle` | 409 `PLATE_TAKEN`; 422 `PLATE_INVALID`, `VIN_FRAGMENT_INVALID` |
| Catálogo | `GET /catalog/models?powertrain=` [P]; la entrega oficial dice que el catálogo está en la base de datos | — | `{brand, model, yearFrom, yearTo}[]` | — |
| Editar | `PUT /vehicles/{id}` [D] | `Vehicle` | `Vehicle` | Como el alta |
| Eliminar | `DELETE /vehicles/{id}` [D] | — | 204 | Ver decisión 2 |
| Calibrar, ajustar y recordatorio | `POST /vehicles/{id}/odometer` [D] T-15; fecha y comparación [L] | `{km, readAt, usageProfile?}`. El uso solo se manda la primera vez o si cambia | 201 `OdometerReadingResult` | 422 `ODOMETER_LOWER_THAN_LAST`, `DATE_IN_FUTURE` |
| Ver la estimación antes de confirmar | `GET /vehicles/{id}/odometer/estimate` [D] T-15.1 | — | `OdometerEstimate` | 404 si no hay lecturas |

El bastidor de 17 caracteres se valida entero **en el móvil**; al servidor llegan solo los 5 primeros [L].

- **Los km y el uso se piden una sola vez**, al empezar [L]. La calibración inicial los enseña ya rellenos.
- **Cada 15-20 días** sale el recordatorio. Con la lectura real, el servidor ve cuánto se ha andado y a qué ritmo, y ajusta el cálculo [L].
- **Motor a partir del bastidor:** la app lo propone si el catálogo propio lo reconoce. Si no, lo elige el usuario. Nunca se inventa [S].

### Semáforo y Plan de Salud

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Inicio | `GET /vehicles/{id}/status` [D] T-21 | — | `VehicleStatus` | — |
| Calibración inicial | `PUT /vehicles/{id}/consumables` [D] T-23 | `{code, lastChangeKm, lastChangeDate, unknown}[]` | 204 | 422 `KM_ABOVE_CURRENT`, `DATE_IN_FUTURE` |
| Plan de Salud | `GET /vehicles/{id}/health-plan` [D] T-20.1 | — | `HealthItem[]`, por urgencia | — |
| Detalle, intervalo propio | `PATCH /vehicles/{id}/consumables/{code}` [D] T-26 | `{customIntervalKm, customIntervalMonths}`; `null` vuelve al de serie | `HealthItem` | 422 `INTERVAL_INVALID` |

Con `unknown: true` el servidor usa la fecha de compra o los km actuales [D] T-23.

### Inspección preventiva y Modo Viaje

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Empezar | `POST /vehicles/{id}/checklists` [D] T-27 | `{type: 'PREVENTIVE' \| 'TRIP', trip?}` y, solo en viaje, `engineCheck` | 201 `{id, steps: {code, requiresColdEngine}[]}` | En viaje: **409 `ENGINE_HOT`** o `TRIP_BLOCKED` |
| Abrir el refrigerante en la preventiva | `POST /checklists/{id}/steps/{code}/unlock` [P] | `engineCheck` | 204 | **409 `ENGINE_HOT`**, solo para ese punto |
| Marcar un punto | `PUT /checklists/{id}/answers/{stepCode}` [P] | `{result: StepResult, origin: ServiceOrigin}` | 204 | 409 `ENGINE_HOT` si es refrigerante, `SELF` y sin abrir; 409 `CHECKLIST_CLOSED` |
| Terminar | `POST /checklists/{id}/complete` [P] | — | `{status, recordId}` | 422 `STEPS_PENDING` |
| Presión | `GET /vehicles/{id}/tire-pressure?load=` [D] T-31 | — | `{frontBar, rearBar, generic}` | — |

**Motor caliente** [L]: una sola pregunta y un solo bloqueo, usados en dos sitios.

| | Modo Viaje | Preventiva |
|---|---|---|
| Cuándo se pregunta | Antes de empezar, siempre | Solo al abrir una fila de refrigerante: una en gasolina y en diésel, dos en el híbrido |
| Qué frena | Todo el viaje | Solo esa fila. Aceite, filtros y lo demás se abren sin preguntar |
| Si lo hace el taller | No aplica | No se pregunta [S]: con `WORKSHOP` el coche ya lo mira un profesional |
| Eléctrico | No se pregunta | No se pregunta |

- `engineCheck` = `{minutesOff: number | null, mechanicOverride: boolean}` [P]. Son los minutos que lleva apagado, no una hora: **la hora la pone el servidor**. Así un móvil con el reloj atrasado no hace pasar por frío un motor recién apagado.
- Si está caliente, el servidor guarda la hora de desbloqueo de ese coche y responde 409 con `details: {remainingMinutes, unlocksAt, waitKept}`. La app cuenta atrás con `remainingMinutes` [P].
- Al reintentar, la app manda `minutesOff: null` y el servidor compara su reloj con la hora que guardó. Si no tiene ninguna guardada, lo trata como recién apagado [P].
- **La espera no se acorta** [L]. Con una espera en marcha para ese coche, contestar otra cosa devuelve 409 `ENGINE_HOT` con lo que queda. Vale siempre la hora más tardía: «recién apagado» otra vez la alarga. Solo se sale esperando o con `mechanicOverride`. Es por coche y la misma para el viaje y la preventiva; `WORKSHOP` sigue sin preguntar.
- `waitKept: true` dice que manda una espera anterior y no lo que se acaba de contestar. La app lo usa para explicarlo [P].
- `mechanicOverride` deja pasar esa vez, pero no borra la espera del coche [P].
- Los 120 minutos los decide el servidor [D]; la app no los tiene escritos.
- `mechanicOverride` deja pasar con el motor caliente. La app pide antes dos confirmaciones y el servidor guarda que se usó [L].
- Un nivel bajo (`LOW`) pone la pieza en ámbar en la preventiva [S]. En Modo Viaje, el refrigerante bajo frena la salida, como en Penpot [D].
- **Para la memoria:** RF-05 y la entrega oficial hablan de «los líquidos bajo el capó». Hay que concretar que en la preventiva es el refrigerante.
- `trip`: `{distance: 'SHORT' | 'MEDIUM' | 'LONG', load: TripLoad, nightOrRain: boolean}` [P].
- Al terminar un viaje se crea un registro `TRIP_CERTIFICATE` en el Historial [D] guía. Con el semáforo en rojo el viaje responde 409 `TRIP_BLOCKED` [P]; que está bloqueado es [D] T-24.1. El nombre interno `TRIP_CERTIFICATE` se puede quedar: el usuario lee «Revisión de salida».

### Historial, facturas y Pasaporte

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Historial, Pasaporte | `GET /vehicles/{id}/passport` [D] T-32.1 | — | `ServiceRecord[]`, del más nuevo al más viejo | — |
| Nuevo registro y pieza guardada en la inspección | `POST /vehicles/{id}/passport` [D] T-32.1 | `ServiceRecord` sin `id`, `hash` ni `voidedByRecordId`. Si es ITV, además `nextDueDate` | 201 `ServiceRecord` | 422 `KM_INVALID`, `KM_OUT_OF_ORDER`, `DATE_IN_FUTURE`, `ITEMS_REQUIRED` |
| Corregir | El mismo `POST` con `voidedRecordId` [D] T-32.1 | — | 201 | 409 `ALREADY_VOIDED` |
| Sello «Historial verificado» | `GET /vehicles/{id}/passport/verify` [D] en T-35, ruta [P] | — | `{valid, records}` | — |
| Exportar PDF | `POST /vehicles/{id}/passport/reports` [P]. **Sustituye** a `GET …/report.pdf` de T-36 | — | `{reportId, issuedAt, vehicle, records, chainHash, signature, verifyUrl}` | 422 `NO_RECORDS` |
| Página del QR | `GET /public/passport/{reportId}/verify` [D] T-47.1; `records` es [P] | — | `{valid, issuedAt, recordCount, extendedAfter, records: {date, km, kind}[]}`. Sin nombre, matrícula completa, taller, notas ni coste | 404 |

- Guardar un cambio actualiza el consumible y recalcula el semáforo [D] T-32.1. La app vuelve a pedir `status`.
- Un registro no se edita ni se borra: no hay `PUT` ni `DELETE` [D] RNF-03.
- **Kilómetros en orden [P].** Se comparan con los demás registros del coche por fecha. Si uno anterior tiene más km o uno posterior tiene menos, 422 `KM_OUT_OF_ORDER` en `fields.km`, con `details: {date, km}` del registro que choca. No cuentan los anulados ni el que se corrige (`voidedRecordId`). **Tampoco los `TRIP_CERTIFICATE`** [L]: sus km son estimados. Los del mismo día no se comparan. Un registro antiguo con menos km vale. La app lo comprueba antes de enviar, también al corregir lo pendiente, pero decide el servidor.
- **Firma [P].** T-47 ya pide firmar «el contenido canónico del informe más el hash final de la cadena»: son datos, no el archivo PDF. Por eso puede hacerse el PDF en el móvil sin sacar la clave del servidor. El bastidor completo se imprime, pero queda **fuera de la firma**, porque el servidor no lo tiene.
- **Qué demuestra y qué no.** `valid` dice que los datos guardados no han cambiado desde que se emitió el informe. No dice que el papel sea igual: alguien puede retocar el PDF y el QR seguirá funcionando. Por eso la página enseña fechas y km para compararlos.
- El PDF se titula «Informe de mantenimiento AutoCheck» [L] y lleva una marca visual [L]. Ningún texto dirá que la marca detecta cambios.
- Adjuntar la factura es opcional [L]. Sin ella, `invoiceHash` va a `null`.

### Avisos, documentos y perfil

| Pantalla | Llamada | Envía | Recibe | Errores |
|---|---|---|---|---|
| Notificaciones | `GET /me/notifications` [P]; T-39 pide la pantalla y no hay ruta | — | `{id, type, vehicleId, dueDate, createdAt, read}[]` | — |
| Marcar leída | `POST /me/notifications/{id}/read` [P] | — | 204 | — |
| Ficha: fechas de ITV y seguro | `PUT /vehicles/{id}/legal-deadlines` [D] T-37 | `{type, dueDate}[]` | `LegalDeadline[]` | 422 `DATE_INVALID` |
| Permiso de avisos | `POST /me/push-token` [D] T-38 | `{token}` | 204 | — |
| Perfil | `PATCH /me` [P]; T-40 pide editar | `{name}` | `User` | 422 |
| Exportar mis datos | `GET /me/export` [D] T-40 | — | JSON completo | — |
| Borrar cuenta | `DELETE /me` [D] T-40 | — | 204 | Ver decisión 2 |

Los PDF de ITV y seguro de la Ficha se guardan solo en el móvil; al servidor van las fechas.

## 6. Tablas del README a las que afecta

| Tabla | Cambio | Marca |
|---|---|---|
| `vehicle` | `vin` pasa a los 5 primeros caracteres y sin único; añadir `ownership` | [L] y [D] guía |
| `service_record` | Añadir `kind`, `origin` y `cost_cents` | [P] |
| `service_record_item` | Añadir `action` y `quantity` | [P] |
| `passport_report` | Guardar datos firmados y `chain_hash`, no un PDF | [P] |
| `maintenance_rule` | Añadir `brand`, que puede ir vacía: primero la regla de la marca y, si no hay, la del motor | [L] que sean los dos; la forma, [P] |
| `checklist_answer` | Quitar `FAIL`; guardar `origin`, cuándo se apagó el motor y si se usó «Soy mecánico» | [L] y [P] |
| `idempotency_key` | No existe: usuario, clave, huella del contenido y respuesta | [P] |
| `notification` | No existe; hace falta para saber qué se ha leído | [P] |

## 7. Cómo lo usa el front mientras no hay back

La app llama siempre a estas rutas. Con `EXPO_PUBLIC_API_MODE` distinto de `real` contesta un simulador dentro de la app, con una franja visible que dice «Datos simulados». Para conectar el back: `EXPO_PUBLIC_API_MODE=real` y `EXPO_PUBLIC_API_URL`. No se toca ninguna pantalla. La firma y los cálculos simulados no valen como reales.

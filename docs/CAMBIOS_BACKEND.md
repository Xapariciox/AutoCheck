# Lo que el front necesita del back, ideas nuevas y cambios

Borrador del 25/12/2026. Lo escribe el front (Luaz, con ayuda de Claude) para el compañero del back. **Es una propuesta para hablarla, no una lista de órdenes.** Si algo no encaja con lo que ya tienes pensado, lo cambiamos.

Las rutas y los tipos completos están en [CONTRATO_API.md](CONTRATO_API.md), en esta misma carpeta.

## 1. Resumen

1. El PR trae el front en `mobile/`: navegación, sesión, piezas comunes y las pantallas. No toca `backend/`, `docker-compose.yml` ni el `CLAUDE.md`.
2. De momento contesta un simulador dentro de la app. Para usar el back real se cambian dos variables (apartado 7).
3. Lo más urgente para empezar a conectar: registro y login, coches, kilómetros y estado del semáforo.
4. Cinco cosas cambian respecto al README, al `CLAUDE.md` y a Trello (apartado 2).
5. Hay ocho preguntas que solo puedes contestar tú y otras propuestas que han salido al hacer las pantallas (apartado 5).
6. Las ideas nuevas, con lo que pedirían al back, están en el apartado 8. Lo que falta por hacer, en el 9.

**Cómo leer las marcas:** **Decidido** = lo ha dicho Luaz el 25/12/2026. **Propuesta** = nos hace falta y lo proponemos nosotros.

## 2. Qué cambia y por qué

### 2.1 El PDF se hace en el móvil

| | |
|---|---|
| Ahora | `GET …/passport/report.pdf` con OpenPDF (T-36) y QR con ZXing (T-47.1) |
| Cambio | **Decidido:** el móvil dibuja el PDF. **Propuesta:** el servidor firma los datos y devuelve número de informe, firma y dirección del QR |
| Motivo | El PDF enseña el bastidor completo, y ese dato no sale del móvil |
| Tarjetas | T-36 cambia. T-47 se queda casi igual: ya pide firmar «el contenido canónico más el hash final de la cadena», que son datos y no un archivo |

La clave `PASSPORT_HMAC_SECRET` sigue solo en el servidor: dentro de una app se puede extraer.

**Ojo con lo que demuestra el QR.** Si alguien retoca el PDF, el QR sigue diciendo que el informe es válido, porque los datos del servidor no han cambiado. Por eso proponemos que la página pública devuelva también fecha, km y tipo de cada registro. Así quien compra el coche los compara con el papel. Sin nombre, matrícula completa, taller, notas ni coste.

### 2.2 Solo 5 caracteres del bastidor

| | |
|---|---|
| Ahora | T-13 guarda los 17 y exige que sea único en el sistema |
| Cambio | **Decidido:** al servidor llegan solo los 5 primeros. El completo se queda en el móvil |
| Motivo | Guardar los menos datos posibles |
| Consecuencia | **Ya no puede ser único:** dos coches del mismo fabricante pueden empezar igual. La app valida los 17 (sin I, O ni Q). La matrícula sigue siendo única por usuario |
| Tarjetas | T-13 |

### 2.3 El motor caliente se comprueba por punto

| | |
|---|---|
| Ahora | T-27 rechaza con 409 todos los líquidos de bajo el capó. El `CLAUDE.md` dice lo mismo |
| Cambio | **Decidido:** en Modo Viaje frena el viaje entero. En la inspección preventiva, solo el refrigerante; aceite, filtros y lo demás se abren sin preguntar |
| Motivo | El refrigerante es el que quema. Además, según Luaz, la preventiva se hace sobre todo en el taller |
| «Soy mecánico» | **Decidido:** deja pasar después de dos confirmaciones en la app. **Propuesta:** el servidor guarda que se usó |
| «En taller» | **Propuesta, sin confirmar:** si la pieza la cambia un taller, no se pregunta |
| La hora | **Propuesta:** la app manda los minutos que lleva apagado (`minutesOff`) y el servidor pone la hora. Con la hora del móvil, un reloj 2 horas atrasado desbloquearía un motor recién apagado |
| Reintento | **Propuesta:** el servidor guarda la hora de desbloqueo de ese coche. Al reintentar, la app manda `minutesOff: null` y vale la guardada |
| La espera no se acorta | **Decidido:** con una espera en marcha para ese coche, contestar otra cosa devuelve 409 `ENGINE_HOT` con lo que queda. Vale la hora más tardía, así que «recién apagado» otra vez la alarga. Solo se sale esperando o con «Soy mecánico». Es la misma para el viaje y la preventiva |
| Detalles | **Propuesta:** el 409 trae `waitKept: true` si manda una espera anterior, para que la app lo explique. «Soy mecánico» deja pasar esa vez, sin borrar la espera |
| Tarjetas | RF-05, T-27, T-28 |

Los 120 minutos siguen siendo del servidor. La app no los tiene escritos.

### 2.4 No hay botón de «Fallo»

| | |
|---|---|
| Ahora | T-29 pide OK, Bajo o Fallo, y un fallo crítico pone el semáforo en rojo |
| Cambio | **Decidido:** cada pieza va por su cuenta y su color sale del cálculo. Ámbar si está por vencer, rojo si ya venció. Inicio coge el peor |
| Lo que marca el usuario | `OK` o `LOW`. **Propuesta:** un nivel bajo pone la pieza en ámbar |
| Tarjetas | T-27, T-29 |

### 2.5 Guardar sin conexión y sin duplicar

| | |
|---|---|
| Ahora | T-41 deja abierto si se bloquea o se pone en cola |
| Cambio | **Decidido:** se guarda sin internet y se envía al volver |
| Problema | Si el servidor guarda pero la respuesta se pierde, el móvil lo reenvía y sale dos veces. Del historial no se puede borrar |
| Propuesta | Cabecera `Idempotency-Key`. Con la misma clave, el servidor devuelve la primera respuesta y no crea nada. Solo recuerda las respuestas correctas: un 409 de motor caliente se vuelve a comprobar |

### 2.6 Otros cambios pequeños

- **Kilómetros** (T-15). **Decidido:** se piden una vez al empezar. El recordatorio de 15-20 días envía la lectura con su fecha y el servidor devuelve lo andado, el ritmo real y la estimación ajustada. La media 50/30/20 de T-15.1 no cambia.
- **Mantenimiento por marca y por motor.** **Decidido** que sean los dos. Falta de dónde salen los datos por marca (pregunta 6).
- **Coches de otra persona.** **Decidido:** el nombre del dueño se queda en el móvil. Al servidor solo va si es propio o de terceros.
- **Entrar con Apple** (T-12.2). **Decidido:** fuera, porque pide una cuenta de pago.
- **Adjuntar la factura es opcional.** **Decidido.** Sin ella, la huella va vacía.

## 3. Tablas y campos

| Tabla | Cambio | Estado |
|---|---|---|
| `vehicle` | `vin` pasa a 5 caracteres y sin único; añadir `ownership` | Decidido |
| `odometer_reading` | Guardar la fecha de la lectura, que puede llegar tarde si se hizo sin conexión | Propuesta |
| `maintenance_rule` | Añadir `brand`, que puede ir vacía: primero la marca y, si no hay, el motor | Decidido que sean los dos; la forma, propuesta |
| `service_record` | Añadir `kind` (mantenimiento, ITV o viaje), `origin` (propio o taller) y `cost_cents` | Propuesta |
| `service_record_item` | Añadir `action` (cambio o rellenado) y `quantity` | Propuesta |
| `checklist_answer` | Quitar «Fallo». Añadir `origin`, cuándo se apagó el motor y si se usó «Soy mecánico» | Decidido y propuesta |
| `passport_report` | Guardar los datos firmados y el hash final, no un PDF | Propuesta |
| `idempotency_key` | Nueva: usuario, clave, huella del contenido y respuesta | Propuesta |
| `notification` | Nueva: hace falta para saber qué avisos se han leído (T-39) | Propuesta |

El trigger que protege `service_record` se queda como está.

## 4. Qué conviene tener primero

Es el orden en que la app puede dejar el simulador. Si te viene mejor otro, dínoslo.

| Paso | Rutas | Qué se puede usar ya |
|---|---|---|
| 1 | `/auth/register`, `/auth/login`, `/auth/refresh`, `/me` | Entrar en la app |
| 2 | `/vehicles`, `/vehicles/{id}/odometer` | Dar de alta el coche y calibrar |
| 3 | `/vehicles/{id}/status`, `/health-plan`, `/consumables` | Semáforo y Plan de Salud |
| 4 | `/vehicles/{id}/passport` | Historial y registros |
| 5 | `/vehicles/{id}/checklists`, `/checklists/{id}/…` | Preventiva y Modo Viaje |
| 6 | `/passport/reports`, `/public/passport/{id}/verify` | Informe y QR |
| 7 | Avisos, fechas de ITV y seguro, perfil, exportar y borrar cuenta | El resto |

## 5. Preguntas para ti

1. **¿Qué pasa al eliminar un coche o la cuenta?** El trigger no deja borrar `service_record`, pero T-40 pide borrar los datos por privacidad. ¿Se borra, se deja sin datos personales o se oculta? La app solo necesita un 204 y que el coche deje de salir.
2. **¿Te parece bien firmar los datos y no el PDF?** Es lo de 2.1.
3. **¿La página del QR puede enseñar fecha, km y tipo de cada registro?** Sin eso, un PDF retocado no se nota.
4. **¿Ves bien comprobar el motor por punto?** Proponemos `POST /checklists/{id}/steps/{code}/unlock`. Si prefieres otra forma, nos vale mientras el 409 sea solo de ese punto.
5. **¿Puedes admitir `Idempotency-Key`?** Si no, hay que buscar otra manera de no duplicar o no habrá guardado sin conexión.
6. **¿De dónde salen los intervalos por marca?** Si no hay fuente fiable, la app pone «según fabricante». No queremos inventar números.
7. **¿Con 5 caracteres del bastidor te basta la matrícula única por usuario?**
8. **¿Qué piezas cuentan para el semáforo?** La inspección tiene celdas que no están en el catálogo del README (lavaparabrisas, por ejemplo) y le faltan otras que sí (correa, filtro de partículas y batería de 12 V). Proponemos que el servidor diga qué códigos caducan.

### Lo que ha salido al hacer las pantallas

Son **propuestas**, salvo la 14. La app ya funciona sin ellas contra el simulador.

9. **Refrigerante bajo en Modo Viaje.** La app manda `LOW` y no deja terminar, así que nunca llega `complete`. ¿Puede el servidor poner la pieza en ámbar al recibir la respuesta? Si no, Inicio seguiría en verde.
10. **Calibración inicial.** Penpot pregunta también por niveles, tipo de híbrido (HEV o PHEV) y salud de la batería. El contrato no tiene campo para eso. ¿Lo añadimos o se queda fuera?
11. **Quitar la fecha de ITV o seguro.** La app envía solo las que tienen fecha. Contamos con que el `PUT` sustituye la lista entera.
12. **Exportar mis datos.** El servidor da su parte y la app añade lo que solo está en el móvil: bastidor, propietario y lista de archivos.
13. **Kilómetros en orden.** Proponemos rechazar con 422 `KM_OUT_OF_ORDER` un registro que no encaje con los demás por fecha: menos km que uno anterior o más que uno posterior. No cuentan los anulados ni el que se corrige, y los del mismo día no se comparan. Un registro antiguo con menos km sigue valiendo. La app avisa antes de enviar, pero lo guardado sin conexión puede llegar tarde: decide el servidor.
14. **Kilómetros de la revisión de salida. Decidido:** no cuentan para la regla 13, porque son estimados y no leídos. Los registros reales siguen contando.

15. **Coche sin ningún dato.** Si el usuario contesta «No lo sé» a todo, `status` debe ser `PENDING`, no `OK`: el README pide gris sin dato inicial. Proponemos que `tripModeAllowed` siga en `true`, porque el viaje se revisa a mano.
16. **«Hace 1 año» en el aceite.** Con el intervalo de 12 meses, la fórmula da consumo 1,00: rojo y viaje bloqueado nada más dar de alta el coche. ¿Lo dejáis así?
17. **Saber si hay conexión.** Sin red, la app llama a `GET /me` cada 10 segundos hasta que contesta algo, aunque sea un error. ¿Te vale o prefieres una ruta más ligera?

## 6. Textos del repo que habría que ajustar

No los hemos tocado. Los cambiamos juntos si te parece bien lo de arriba.

| Dónde | Dice | Propuesta |
|---|---|---|
| `CLAUDE.md`, móvil | React Navigation | Expo Router, que va encima de React Navigation |
| `CLAUDE.md`, pasaporte | Informes con OpenPDF y QR de ZXing | El servidor firma los datos; el móvil dibuja PDF y QR |
| `CLAUDE.md`, checklist | Se bloquean los líquidos con menos de 2 horas | En la preventiva, solo el refrigerante; «Soy mecánico» puede seguir |
| `README.md`, RF-02 y Garaje | Alta con VIN | El completo solo en el móvil; al servidor, 5 caracteres |
| `README.md`, RF-05 y Gatekeeper | Bloquea el checklist de líquidos | Lo mismo que en el `CLAUDE.md` |
| Trello | T-13, T-15, T-27, T-28, T-29, T-36, T-41 y T-47.1 | Según el apartado 2 |

## 7. Cómo conectar el back real

1. Arranca el back como dice el `README.md` y mira que responda `http://localhost:8080/actuator/health`.
2. En la configuración de `mobile/`, sin subirla al repo, pon:
   - `EXPO_PUBLIC_API_MODE=real`
   - `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080` en el emulador de Android, o `http://<IP de tu ordenador>:8080` en un móvil. La app añade `/api/v1`.
3. Arranca con `npm run start:clear`, para que coja los valores nuevos.

**Cómo saber que va bien:**
- Desaparece la franja «Datos simulados». Si sigue saliendo, está contestando el simulador.
- Te registras, entras y tu coche sigue ahí al cerrar y abrir la app.
- Con unos km menores que los anteriores, el error sale junto al campo. Quiere decir que el formato de error coincide.
- Con el back apagado, la app avisa y no se queda en blanco.

**Si algo no cuadra**, lo primero que hay que mirar es el formato del error (apartado 3 del contrato) y los nombres de los campos en `mobile/src/api/types.ts`.

**Aviso de conexión:** con el back apagado sale «Modo sin conexión» y, al volver a encenderlo, «Ya tienes conexión» y se envía solo lo pendiente.

**Sin probar todavía:** la app nunca ha hablado con el back real, porque estas rutas aún no existen.

## 8. Ideas nuevas

### Ya están en la app

| Idea | De quién | Cómo ha quedado | Qué pide al back |
|---|---|---|---|
| Dibujos en la inspección preventiva | Luaz | Esquema del motor y del coche con las piezas numeradas igual que en la lista. Cambia según el motor y la carrocería. Es orientativo | Nada |
| Foto de tu motor con números | Luaz | El usuario pone una foto y coloca los números, con pistas para reconocer cada pieza | Nada: la foto y las posiciones se quedan en el móvil |
| Logo de la marca en el coche | Luaz | 42 marcas. Si falta el logo, sale el nombre | Nada. Conviene que `brand` llegue siempre escrita igual |
| Marca y año sugeridos por el bastidor | Luaz | Solo sugiere y nunca pisa lo escrito. Si no lo sabe, lo deja vacío | Nada |
| Relación «Cliente» | Luaz | Para que un mecánico lleve los coches de sus clientes. El cambio de titular queda fuera | Nada: la relación se queda en el móvil |
| Aviso de conexión | Luaz | «Modo sin conexión» y «Ya tienes conexión» | Punto 17 del apartado 5 |

### Siguiente reto: base de coches desde 1998, también sin conexión

Idea de Luaz. **Sin empezar y por diseñar entre todos.**

- Cubrir los coches de 1998 a hoy, agrupados por **marca → modelo → generación y años → motor**.
- Hay que llegar hasta el motor. Un Renault Espace IV de gasolina y uno diésel son el mismo coche por fuera, pero no llevan el mismo mantenimiento.
- La base va dentro de la app para funcionar sin internet, y se actualiza cuando haya conexión.
- Propuesta: empezar por pocos modelos comprobados. El resto usa el plan general de su combustible y la app avisa de que es orientativo.

**Qué pediría al back (propuesta):**
- Tablas de marca, modelo, generación y motor. `maintenance_rule` colgaría del motor. Esto amplía el campo `brand` del apartado 3: mejor decidirlo antes de crear la tabla.
- Una ruta que diga la versión de la base y devuelva solo lo que ha cambiado desde la que tiene el móvil.
- De cada intervalo, guardar la fuente y si alguien lo ha comprobado.

**Por evaluar, propuesta de una compañera:** usar IA gratis o consultas cortas en internet que devuelvan JSON con el modelo exacto y sus datos. Encaja para preparar borradores que revise una persona. No para preguntar en vivo: puede inventar intervalos y necesita conexión. Hay que mirar los límites y las condiciones de cada servicio.

**Por decidir:** de dónde salen los datos, con qué licencia y quién los comprueba.

### Para más adelante: que la IA coloque los números en la foto

Idea de Luaz, aparcada. La IA propondría dónde está cada pieza y el usuario lo confirmaría. Empezaríamos por 2 o 3 modelos, con fotos propias o con permiso.

Si se analiza en el servidor, hace falta pedir permiso al usuario y cambiar lo que la app dice hoy: que la foto se queda en el móvil. Referencia: Malta, Mendes y Farinha (2021), https://doi.org/10.3390/app11114758.

### Para la defensa

Dibujos exactos de 4 o 5 modelos, comprobados con el coche delante.

## 9. Qué falta y qué hay que cambiar

**Con el back**
- Contestar las preguntas del apartado 5 y ajustar los textos del 6.
- Conectar la app con el servidor real y probar un corte de red de verdad.

**En el front**
- Entrar con Google: faltan las claves (T-12.1).
- Avisos fuera de la app: falta instalar `expo-notifications`. Ahora solo se ven dentro.
- Textos de Términos y Privacidad: hay que escribirlos.
- Probar a fondo en el móvil la cámara, la galería, el PDF y compartir. En iPhone no se ha probado nada.
- iPhone: las facturas entrarían en la copia de iCloud. Hay que decidir qué hacemos.
- Que alguien que sepa de mecánica revise las pistas y los sitios del esquema del motor.
- Actualizar librerías: hay avisos de seguridad en dependencias.

**Antes de publicar la app**
- Los logos son marcas registradas, aunque los dibujos (simple-icons 16.41.0) tengan licencia CC0. Hay que mirar su uso, quitarlos o pedir permiso.

## 10. Uso de IA

La idea, la investigación, el diseño de la interfaz y las decisiones son del equipo. Se ha usado IA generativa como herramienta de apoyo para escribir buena parte del código de la app y sus tests, dibujar los esquemas del motor y buscar referencias. El equipo tiene que revisar el código y saber explicarlo.

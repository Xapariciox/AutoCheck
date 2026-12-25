# AutoCheck · front · LEE ESTO ANTES DE TOCAR NADA

**Tipo:** proyecto real (TFG de DAM, tres personas). **Front:** Luaz. **Última revisión:** 25/12/2026.
Para cualquier IA. Responde en español de España. Código e identificadores en inglés; textos de la app en español, en `src/i18n/es.ts`.

AutoCheck es un copiloto de mantenimiento preventivo: un semáforo dice cómo está el coche, y el historial se exporta en PDF. **Registra y avisa. No certifica, no autoriza y no garantiza nada.**

## 1. Antes de escribir una línea

1. Lee este archivo entero y `../docs/CAMBIOS_BACKEND.md` (qué se decidió, qué cambia y qué ideas hay). El registro de trabajo diario lo guarda Luaz fuera del repo.
2. Lee el `CLAUDE.md` de la raíz: reglas del equipo, del back, de ramas y de commits. **Es del compañero: no se edita desde aquí.** Si choca con este archivo, mira la sección 7.
3. Mira `git status`. Puede haber trabajo sin commit de otra sesión: **no lo descartes, no lo sobrescribas y no hagas `git checkout`, `reset`, `clean` ni `stash` sobre él.**
4. Di qué vas a cambiar, en qué archivos y cómo lo comprobarás. Si es una pantalla o un flujo nuevo, espera el OK de Luaz.
5. Si no sabes algo, **pregunta. No rellenes el hueco.** De ahí salieron las incoherencias que hubo que corregir el 25/12.

## 2. Qué documento manda

Si dos se contradicen, gana el de más arriba. Avisa a Luaz de la contradicción.

| Orden | Documento | Dónde |
|---|---|---|
| 1 | Decisiones de Luaz del 25/12 | `../docs/CAMBIOS_BACKEND.md` |
| 2 | Entrega oficial del 17/12 y su copia con cambios (propuesta, sin aprobar) | Carpeta compartida de Luaz |
| 3 | Guía de diseño: colores, letras, componentes y mapa de pantallas | Carpeta compartida de Luaz |
| 4 | Contrato con el back | `../docs/CONTRATO_API.md` |
| 5 | Anteproyecto: reglas, casos límite y diagramas | Carpeta compartida de Luaz |
| 6 | Penpot, archivo «Nuevo Archivo 3» | Cambios hechos: `CAMBIOS_PENPOT.md`, en la carpeta compartida |

Pide a Luaz los que están en su carpeta. No copies esos documentos aquí: habría dos versiones.

## 3. Reglas de negocio que NO se cambian sin Luaz

**Semáforo**
- Tres colores: verde, ámbar y rojo. El gris es «sin calibrar», no un cuarto estado.
- Cada pieza de la preventiva va por su cuenta. **El color lo calcula el servidor**: ámbar si está por vencer, rojo si ya venció. El de Inicio coge el peor. No hay botón manual de «Fallo».
- La app **nunca** recalcula semáforo, porcentajes ni fechas. Solo los enseña.

**Motor caliente (Gatekeeper, 2 horas)**
- Es una sola pieza con dos usos: en Modo Viaje bloquea antes de empezar; en la preventiva, **solo la fila del refrigerante**. Aceite, filtros y lo demás se abren sin preguntar.
- En eléctrico no sale nunca.
- «Soy mecánico» existe y pide **dos** confirmaciones. Es molesto a propósito: protege al novato.

**Privacidad**
- Solo en el móvil: fotos, facturas, PDF de ITV y seguro, bastidor completo, PDF del informe y nombre del dueño si el coche es de otra persona.
- Al servidor: cuenta, datos del coche, mantenimientos, huella SHA-256 de la factura y los **5 primeros** caracteres del bastidor.
- Tokens en SecureStore, nunca en AsyncStorage. Nada de datos personales en `console.log`.

**Kilómetros**
- Se piden una vez al empezar. Después, un recordatorio cada 15-20 días que sirve para ajustar el cálculo.
- Uso diario, igual en los cuatro motores: menos de 20, unos 35 y más de 70 km.

**Historial y PDF**
- Un registro guardado no se edita ni se borra: se corrige con otro que lo anula.
- El PDF se dibuja en el móvil y se titula «Informe de mantenimiento AutoCheck». Enseña el bastidor completo. La clave de firma **nunca** va en la app.
- La marca del PDF es visual. No digas que detecta cambios: eso se comprueba con el QR, comparando fechas y kilómetros.

**Sin internet**
- Se puede guardar: va a una cola y se envía al volver la conexión. Tiene que verse que está pendiente.

**Palabras prohibidas en la app:** «Certificado», «Certificar», «Oficial», «Autorizado», «Apto circular», «Íntegro», «Garantizado». Usa «Informe», «Revisión», «Al día», «Registrado», «Adjunta».

**Fuera de esta versión:** entrar con Apple, talleres aliados, cuentas de taller y copia de facturas en la nube. No las empieces.

## 4. Mapa del código

| Carpeta | Qué hay | Cuidado |
|---|---|---|
| `src/app/` | Una pantalla por archivo (Expo Router) | Aquí no van componentes ni lógica |
| `src/components/` | Piezas comunes | **Busca aquí antes de crear otra.** Se amplían, no se duplican |
| `src/features/` | Piezas de una sola zona | |
| `src/api/` | Cliente, rutas, tipos y simulador | Los tipos siguen el contrato. No inventes rutas |
| `src/api/mock/` | Simulador sin back | Sus cálculos **no valen como reales** |
| `src/config/assumptions.ts` | Supuestos sin confirmar | Un supuesto nuevo va aquí, no suelto en una pantalla |
| `src/theme/` | Colores, letras, radios y espacios | Ningún color ni tamaño escrito a mano |
| `src/config/powertrainConfig.ts` | Piezas de cada motor | Una pieza nueva se añade aquí, no en una pantalla |
| `src/i18n/` | Textos por zonas; `es.ts` los junta | Ningún texto suelto en las pantallas |
| `src/store/` | Lo que se guarda en el móvil: sesión, coche activo, bastidor (cifrado), facturas, cola sin conexión y último estado visto | El bastidor solo en `privateVehicle.ts`. Al borrar un coche, `localData.ts` |
| `src/testing.tsx` | Ayudas para los tests que abren la app entera | No es código de la app |

Para conectar el back: `EXPO_PUBLIC_API_MODE=real` y `EXPO_PUBLIC_API_URL`. No se toca ninguna pantalla. Mientras tanto, la franja «Datos simulados» **tiene que verse**.

## 5. Penpot

- 64 dibujos son unas 22 pantallas: las variantes de motor se resuelven con datos, **no con una pantalla por motor**.
- Edita solo si Luaz lo pide. Antes, guarda una versión. Lo nuevo va en una página aparte; no muevas ni borres lo suyo.
- Apunta cada cambio en `CAMBIOS_PENPOT.md`: qué ponía y qué pone.

## 6. Antes de decir «ya está»

Desde `mobile/`, y con el resultado real copiado:

```bash
npm run typecheck
npm run lint
npm test
```

- Abre la app y mira la pantalla. Que pasen los tests no demuestra que se vea bien.
- No borres ni aflojes un test para que pase.
- **Sin commit, push ni PR hasta que Luaz lo diga.** Rama y mensajes, como manda el `CLAUDE.md`. Nunca a `main`.
- No toques `backend/`, `docker-compose.yml` ni la CI. No subas `.env`.
- Al acabar, dile a Luaz qué has cambiado, para su registro: fecha, quién, qué, archivos, tests y qué falta.

## 7. Choques conocidos con el `CLAUDE.md`, por hablar con el equipo

No los arregles por tu cuenta.

| El `CLAUDE.md` dice | Lo decidido el 25/12 |
|---|---|
| Se bloquean todos los líquidos con menos de 2 horas | En la preventiva, solo el refrigerante, y «Soy mecánico» puede continuar |
| El PDF lo hace el servidor con OpenPDF | Lo dibuja el móvil. Propuesta: el servidor firma los datos |
| React Navigation | Expo Router |
| Un fallo crítico de la revisión pone el semáforo en rojo | El rojo sale del cálculo de cada pieza |

Siguen abiertas: qué se borra al eliminar un coche, si el servidor firma los datos y cómo exigir bastidor único con 5 caracteres (T-13).

---

# Reglas de Expo

Esta parte es la original del proyecto y sigue valiendo entera.

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

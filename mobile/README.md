# Mobile

App móvil de AutoCheck: React Native · Expo · TypeScript.

Consulta el [README principal](../README.md) para la puesta en marcha y los tests.

---

## Capa de red [T-03.3]

### Configuración de la URL del backend

La app lee la URL base desde la variable de entorno `EXPO_PUBLIC_API_URL`, definida en el archivo `.env` dentro de `/mobile`.

El valor correcto depende del dispositivo desde el que corras la app:

| Entorno | URL recomendada | Por qué |
|---|---|---|
| Emulador Android | `http://10.0.2.2:8080` | El emulador Android enruta `10.0.2.2` al `localhost` del equipo host |
| Simulador iOS | `http://localhost:8080` | Comparte la red del Mac directamente |
| Dispositivo físico (misma red WiFi) | `http://<IP-local>:8080` | El móvil accede al backend por la IP de tu máquina en la red local |
| Expo Go en dispositivo (tunnel) | `http://<IP-local>:8080` | Igual que el caso anterior |

Ejemplo de `.env` para emulador Android:

```bash
EXPO_PUBLIC_API_URL=http://10.0.2.2:8080
```

Ejemplo para dispositivo físico (donde tu máquina tiene IP `192.168.1.100`):

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.100:8080
```

> **Nota de seguridad**: `EXPO_PUBLIC_*` queda incrustado en el bundle compilado. Nunca pongas aquí URLs con credenciales ni secretos.

### Qué hace la capa de red

| Archivo | Responsabilidad |
|---|---|
| `src/api/client.ts` | Instancia única de Axios con `baseURL`, `timeout` de 10 s e interceptor que convierte cualquier error en `ApiError` tipado |
| `src/api/queryClient.ts` | `QueryClient` de TanStack Query con `staleTime` de 5 min, `retry` de 2 y `gcTime` de 10 min |
| `src/api/useHealth.ts` | Hook de ejemplo que llama a `GET /actuator/health` y devuelve el estado del servidor |
| `src/api/index.ts` | Punto de entrada público de la capa de red |

### Tests

Los tests de la capa de red usan MSW v3 (`setupServer`) para interceptar las peticiones de Axios sin levantar el backend real:

```bash
npm test -- --testPathPatterns="useHealth"
```

Cubre dos casos: respuesta `UP` correcta y error de red (status 0).

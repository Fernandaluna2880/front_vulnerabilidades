# CyberPulse · Centro de operaciones de seguridad (SOC)

Este repositorio contiene la **interfaz web** de CyberPulse. Es el lugar donde el equipo de seguridad ve el estado de sus activos, detecta amenazas, gestiona incidentes y controla quién tiene acceso. La API, la base de datos y el motor de análisis están en el proyecto hermano `../back_vulnerabilidades`.

---

## 1. ¿Qué es CyberPulse y qué problema resuelve?

Imagina que una organización tiene dominios, servidores, correos y credenciales que deben vigilarse. Cuando aparece una filtración, un puerto expuesto o un incidente, la información suele estar repartida entre varias herramientas y correos. CyberPulse reúne todo en **una sola pantalla**:

| Sin CyberPulse | Con CyberPulse |
| --- | --- |
| Varias herramientas sin relación | Una vista única de riesgos, amenazas e incidentes |
| Alertas que llegan tarde | Avisos en tiempo real mientras trabajas |
| Difícil saber quién cambió qué | Bitácora de auditoría y roles definidos |
| Datos sensibles expuestos en hojas de cálculo | Valores cifrados y visibles solo según el rol |

En una frase: **es un panel de seguridad que convierte señales dispersas en decisiones claras.**

---

## 2. Arquitectura general

```
Navegador
   │  http://localhost:3000  (interfaz)  o  http://localhost:5173 (desarrollo)
   ▼
Frontend React (este repo)
   │  /api/v1/*
   ▼
nginx del frontend ──(HTTP interno)──▶ API Go (back_vulnerabilidades)
                                         │
                          ┌──────────────┼──────────────┐
                          ▼              ▼              ▼
                      PostgreSQL      Redis        Workers de análisis
                    (datos, auditoría) (sesiones,  (HIBP, Shodan,
                                        rate limit) VirusTotal / sandbox)
```

**Tecnologías del frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts y Axios.

**Tecnologías del backend:** Go + Gin, PostgreSQL, Redis, JWT RS256, TOTP MFA, AES-256-GCM y Server-Sent Events (SSE).

La interfaz no guarda datos sensibles: todo viene de la API. El token de acceso se mantiene en memoria y el token de refresco vive en una cookie `HttpOnly` del navegador.

---

## 3. Cómo se usa el producto (flujo natural)

1. **Entrar.** El usuario inicia sesión con correo y contraseña. Si tiene MFA activado, introduce un código de 6 dígitos.
2. **Ver el resumen.** La vista principal responde a: *¿ cómo está mi entorno hoy?*
3. **Investigar una señal.** En el escáner consulta un dominio, IP, URL o correo. Puede hacer una consulta inmediata o encolar un análisis en segundo plano.
4. **Revisar activos.** El inventario muestra qué se vigila, con valores ocultos y nivel de criticidad.
5. **Gestionar incidentes.** Se abre un caso, se cambia su estado, se asigna y se documenta en una bitácora.
6. **Administrar acceso.** El administrador crea usuarios, cambia roles y consulta la auditoría.
7. **Recibir avisos.** Mientras navega, las alertas llegan solas al icono de campana vía SSE.

---

## 4. Roles y permisos

| Rol | Qué puede hacer | Qué NO puede hacer |
| --- | --- | --- |
| **Administrador** | Todo: usuarios, roles, activos, escaneos, incidentes y auditoría | — |
| **Analista** | Consultar y crear/editar activos, lanzar análisis, gestionar incidentes | Administrar usuarios ni roles |
| **Lector** | Ver resumen, activos, escaneos, alertas e incidentes | Modificar datos ni lanzar análisis |

El frontend oculta acciones según el rol, pero **la autoridad real está en el backend**: cada endpoint valida el rol y la pertenencia de los datos (anti-BOLA). La UI es una capa de comodidad, no la única barrera.

---

## 5. Las vistas, una por una

### 5.1 Inicio de sesión (`/login`)

**Para qué sirve:** autenticar al usuario y, si corresponde, pedir el segundo factor.

**Qué contiene:**
- Correo y contraseña con autocompletado del navegador.
- Paso MFA con código TOTP de 6 dígitos.
- Botones de cuentas de prueba que rellenan el formulario automáticamente.

**Cómo explicarlo:** *«El login no guarda la sesión en el navegador: pide un token de corta duración al backend. Si el usuario tiene MFA, el primer paso devuelve un desafío y el segundo devuelve el token definitivo».*

### 5.2 Resumen (`/`)

**Para qué sirve:** dar una respuesta rápida a *¿qué necesita atención ahora?*

**Qué muestra:**
- Saludo personalizado con la fecha del día.
- Cuatro indicadores: riesgo global, incidentes abiertos, hallazgos críticos y análisis recientes.
- Gráfica de actividad de los últimos 7 días (riesgo, incidentes y análisis).
- Medidor de riesgo con MTTD (tiempo hasta detectar) y MTTR (tiempo hasta resolver).
- Distribución de hallazgos por severidad y fuentes de inteligencia.
- Últimas alertas y últimos incidentes, con enlace al listado completo.

**Cómo explicarlo:** *«Es la vista ejecutiva: no muestra datos crudos, sino indicadores accionables. Un analista entra aquí, detecta un número alto de incidentes abiertos y salta a la vista de incidentes».*

### 5.3 Escáner de amenazas (`/scanner`)

**Para qué sirve:** consultar indicadores de riesgo y lanzar análisis en segundo plano.

**Dos acciones diferenciadas:**
- **Consultar ahora:** respuesta inmediata de una o varias fuentes (Have I Been Pwned, Shodan, VirusTotal).
- **Analizar:** encola un trabajo; el backend lo procesa con workers y la tabla se actualiza sola cada 15 segundos.

**Resultados:** puntuación de riesgo, severidad, indicadores y hallazgos concretos (por ejemplo, un CVE).

**Modo sandbox:** si no hay claves API configuradas, el sistema usa datos simulados. Así se puede demostrar el flujo completo sin credenciales de proveedores externos.

**Cómo explicarlo:** *«Separamos la consulta síncrona del análisis asíncrono. La primera es para revisar algo ya; la segunda para no bloquear la interfaz cuando el análisis tarda».*

### 5.4 Activos monitoreados (`/assets`)

**Para qué sirve:** mantener el inventario de lo que se vigila.

**Qué permite:**
- Añadir dominios, IPs, correos, URLs o credenciales.
- Asignar nombre visible, criticidad (1 a 5), etiquetas y estado.
- Cambiar el estado desde la tabla y eliminar activos (según rol).

**Detalle importante:** el valor real se cifra en el backend con AES-256-GCM; en la tabla solo se ve una versión enmascarada.

**Cómo explicarlo:** *«El activo es la unidad base: los análisis y los incidentes se asocian a él. El valor sensible nunca se muestra en claro en la interfaz».*

### 5.5 Incidentes (`/incidents`)

**Para qué sirve:** gestionar el ciclo de vida completo de un caso de seguridad.

**Qué permite:**
- Filtrar por severidad y estado.
- Crear incidentes con título, descripción, severidad y activo relacionado.
- Ver el detalle en un panel lateral: descripción, estado, severidad y bitácora.
- Registrar entradas (comentario, asignación, cambio de estado o escalado).
- Marcar como resuelto o eliminar.

**Estados:** abierto → en investigación → contenido → resuelto → cerrado.

**Cómo explicarlo:** *«La bitácora es la parte clave: convierte un incidente en un expediente auditable. Cada acción queda fechada y asociada al usuario que la hizo».*

### 5.6 Usuarios y permisos (`/rbac`)

**Para qué sirve:** administrar cuentas y saber qué pasó en el sistema.

**Qué permite (solo administrador):**
- Crear usuarios con contraseña temporal y rol.
- Cambiar el rol o desactivar una cuenta.
- Consultar la bitácora de auditoría: acción, recurso, IP y fecha.

**Cómo explicarlo:** *«RBAC significa control de acceso basado en roles. La interfaz es simple a propósito: el backend es quien valida cada permiso».*

### 5.7 Campana de alertas y menú de usuario

- **Campana:** muestra los eventos SSE en tiempo real (alertas de seguridad, análisis terminados o fallidos, incidentes creados/actualizados). El contador se limpia al abrirla.
- **Menú de usuario:** Configurar o gestionar MFA y cerrar sesión.

---

## 6. Piezas técnicas que conviene conocer

| Archivo | Responsabilidad |
| --- | --- |
| `src/api/client.ts` | Cliente Axios. Añade el Bearer token, reintenta automáticamente tras un 401 refrescando la sesión y muestra errores legibles. |
| `src/api/endpoints.ts` | Todas las llamadas a la API agrupadas por dominio (`authApi`, `assetApi`, `scanApi`, `incidentApi`, `userApi`, `metricsApi`). |
| `src/context/AuthContext.tsx` | Estado de sesión: usuario, token, login, MFA, logout y comprobación de roles. |
| `src/context/AlertContext.tsx` | Suscripción SSE a `/api/v1/events/stream` y lista de alertas en vivo. |
| `src/components/ProtectedRoute.tsx` | Redirige a `/login` si no hay sesión y muestra un 403 si el rol no es suficiente. |
| `src/components/PageHeader.tsx` / `EmptyState.tsx` | Encabezados y estados vacíos coherentes en toda la app. |
| `src/lib/labels.ts` | Traduce estados, roles y acciones a lenguaje natural. |
| `src/types.ts` | Contratos de datos compartidos con la API. |

**Refresh de token, en corto:** el access token dura 15 minutos. Si una petición devuelve 401, el cliente llama una sola vez a `/auth/refresh` usando la cookie, obtiene un token nuevo y repite la petición original. Las cookies de refresco se rotan; reutilizar una antigua revoca la familia de tokens.

---

## 7. Seguridad aplicada

| Mecanismo | Dónde se ve |
| --- | --- |
| JWT firmado con RS256 | Authorization Bearer en cada petición |
| Refresh rotatorio en cookie HttpOnly / SameSite=Strict | Renovación silenciosa de sesión |
| MFA TOTP | Login y menú de usuario |
| AES-256-GCM | Valores de activos sensibles |
| RBAC | Menú, botones y validación en backend |
| Rate limiting | Login, MFA y API general |
| Auditoría | Vista de usuarios y permisos |
| SSE con token en query | Alertas en tiempo real (EventSource no permite cabeceras) |

---

## 8. Glosario rápido

- **Activo:** algo que se vigila (dominio, IP, correo, URL o credencial).
- **Hallazgo / finding:** problema concreto detectado en un análisis, con severidad y evidencia.
- **Análisis / scan:** ejecución de una o varias fuentes contra un objetivo.
- **Amenaza / threat event:** señal de inteligencia (credencial filtrada, exposición, etc.).
- **Incidente:** caso de trabajo humano derivado de una señal o hallazgo.
- **Riesgo:** número agregado (0–100) que resume la postura de seguridad.
- **MTTD / MTTR:** tiempos medios de detección y de resolución.
- **Sandbox:** modo de demostración cuando faltan claves de proveedores reales.

---

## 9. Cómo arrancar

```bash
# Backend (PostgreSQL, Redis, API y proxy TLS)
cd ../back_vulnerabilidades
docker compose up -d --build
cd ../front_vulnerabilidades

# Frontend
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

Para ver el frontend ya containerizado:

```bash
cd ../back_vulnerabilidades && make frontend
# http://localhost:3000
```

Cuentas de prueba:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@cyberpulse.local | Admin!2026Secure |
| Analista | analyst@cyberpulse.local | Analyst!2026Secure |
| Lector | viewer@cyberpulse.local | Viewer!2026Secure |

Comandos útiles: `npm run typecheck`, `npm run build`, `npm run preview`.

---

## 10. Guion para explicar el proyecto en 2 minutos

> «CyberPulse es un centro de operaciones de seguridad. El backend está hecho en Go y guarda todo en PostgreSQL y Redis; el frontend es React y solo presenta la información.
>
> El flujo empieza con un login seguro: JWT de corta duración, refresco rotatorio en cookie y MFA opcional. Según el rol —administrador, analista o lector— el usuario ve más o menos acciones, y el backend valida cada permiso.
>
> Desde el resumen se ve la postura de seguridad: riesgo, incidentes abiertos y tiempos de respuesta. En el escáner se consultan dominios o correos contra Have I Been Pwned, Shodan y VirusTotal, o se lanzan análisis en segundo plano. Los activos se guardan cifrados y los incidentes llevan una bitácora completa.
>
> Mientras el analista trabaja, las alertas llegan en tiempo real por SSE a la campana. Todo queda auditado. Es, en resumen, una herramienta para pasar de señales dispersas a decisiones claras y trazables.»

**Demo sugerida (5 minutos):** entrar como administrador → ver el resumen → consultar `cyberpulse.local` en el escáner → abrir un incidente y añadir una nota → crear un usuario lector → mostrar la bitácora de auditoría → activar MFA desde el menú.

---

## 11. Criterios de diseño de la interfaz

### Paleta elegida (psicología del color)

No se usan degradados. Cada color tiene un significado y aparece solo cuando aporta información:

| Color | Uso en la interfaz | Por qué |
| --- | --- | --- |
| **Carbón cálido** `#0B0F14` | Fondo general | Reduce la fatiga visual y hace que cualquier color encendido signifique algo. Es más sereno que el azul neón típico de un SOC. |
| **Gris cálido** `#A9B3BD` / `#E9EDF1` | Texto secundario y principal | Lectura cómoda en sesiones largas, sin el sesgo frío del gris azulado. |
| **Turquesa profundo** `#2F9E8F` | Botón principal, foco, enlaces, riesgo controlado | Transmite calma, competencia y confianza; invita a actuar sin precipitar. Es el color de acción. |
| **Ámbar apagado** `#D99A45` | Aviso de atención, severidad alta, métrica destacada | Llama la mirada de forma cálida. Urge a revisar, pero no provoca alarma como un rojo puro. |
| **Coral apagado** `#CC6262` | Solo severidad crítica y errores | Conserva la señal de peligro, pero atenuada para evitar fatiga de alertas. |
| **Verde salvia** `#639C7B` | Estados correctos, análisis terminados, riesgo controlado | Asociado a estabilidad y resolución, menos «semáforo» que un verde brillante. |
| **Azul apagado** `#5C88B5` | Información neutral y fuentes de datos | Aporta profundidad sin competir con la acción principal. |

### Tipografía y composición

- **Titulares y cifras grandes:** familia editorial serif (`Iowan Old Style`, `Palatino`, `Georgia`). Da personalidad y evita el aspecto «plantilla de dashboard».
- **Interfaz y tablas:** sans del sistema, con encabezados de tabla pequeños y espaciados.
- **Indicadores y valores técnicos:** monoespacio, para que se lean como datos y no como texto decorativo.
- **Sin degradados ni resplandores:** la jerarquía se construye con tamaño, espacio en blanco, reglas de 1 px y color semántico.
- **Avisos intencionales:** el resumen usa una franja ámbar para decir *«mira aquí primero»*; las cuatro métricas viven en una sola tabla con divisores, no en cuatro cajas aisladas.
- **Lenguaje humano:** se explica *para qué* sirve cada pantalla y hay estados vacíos con una acción siguiente.

Si algo no se entiende en la pantalla, es un problema de diseño, no del usuario.

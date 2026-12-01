# AUDIT_REPORT — segunda ronda (lint, reglas, configuración, dependencias)

Estado verificado en este entorno (Node 24, Java 21, sin Android SDK, sin acceso a storage.googleapis.com, Gradle ni Maven).

## Resultados
| Verificación | Estado |
|---|---|
| TypeScript (`tsc --noEmit`) | ✅ 0 errores |
| ESLint (`expo lint` / `eslint .`) | ✅ **0 errores, 0 advertencias** (antes: 11 / 28+) |
| Lint de reglas Firestore (parser oficial ANTLR + reglas anti-abiertas) | ✅ sin errores |
| Pruebas lógicas (`npm test`) | ✅ 13/13 |
| Reglas de Firestore en emulador (`npm run test:rules`) | ❌ **No ejecutadas** (ver abajo). Reglas **NO aprobadas** hasta correrlas |
| `expo export` Android / iOS | ✅ ambos generan bundle, **sin** el aviso de `googleServicesFile` |
| `expo export` web | ➖ No soportado: el proyecto no incluye `react-native-web`/`react-dom` ni plataforma web (no se añadió) |
| `expo prebuild` Android e iOS (copia temporal) | ✅ plugins, permisos y widgets generados (Kotlin/Swift) |
| Build de desarrollo / APK | ❌ imposible aquí (sin Android SDK; Gradle/Maven bloqueados; `eas build` requiere tu login) |
| `expo install --check` | ✅ "up to date" pero **sin red** (valida contra el mapa local de SDK 58) |
| `npm audit` | ✅ **0 vulnerabilidades** (antes 3 moderadas) |

## Lint: causas y arreglos (sin silenciar reglas)
Los `setState` dentro de efectos se eliminaron con estado derivado:
- `db.ts`: `useQuery(query|null)` / `useDocData(ref)` etiquetan los datos con la consulta que los produjo; `loading` se deriva. Las consultas ahora son estables (`useMemo`), y `col`/`ref`/`nameOf` del contexto son estables (`useCallback`) y el valor del contexto está memoizado → menos renders y sin suscripciones repetidas.
- `auth.tsx`, `couple.tsx` (tokens), `diary.tsx` (borrador ligado a día+texto guardado), `schedule.tsx` (borrador `draft` en vez de efecto), `Dates.tsx` (panel que se monta al abrir), `capsule.tsx` (`now` en estado en vez de `Date.now()` en render), `useReminders.ts` (deps simples), `widgetSync.ts` (`useCallback`, `import()` diferido en vez de `require`), `_layout` (displayName, orden de imports), `firebase.ts`/`reminders.ts` (imports duplicados), `scripts/doctor.mjs`.
- `notify.ts`: `AndroidImportance` es un **falso positivo** de `import/namespace` (el enum existe en tiempo de ejecución vía `export *`); se resolvió con import nombrado, sin desactivar la regla.
- Instalados `eslint@9` y `eslint-config-expo@~58` como devDependencies + `eslint.config.js` (no existían en el ZIP anterior).

## Emulador de Firestore: causa del cierre con código 1
**No pude reproducirlo ni ver tus logs**: aquí el JAR no se puede descargar (probado: `firebase emulators:exec` falla en la descarga; GitHub/conda/PyPI/npm no lo alojan). Causas habituales, en orden de probabilidad: (1) Java < 21 (firebase-tools 15 lo exige), (2) puertos 8080/4400/4500/9150 ocupados, (3) error de arranque visible en `firestore-debug.log`. Cambios para ayudarte: `firebase.json` fija `127.0.0.1` (evita problemas IPv6 vistos aquí con `::1`) y `npm run test:rules` ahora diagnostica Java/puertos/sintaxis y **imprime el log** si falla. Si persiste, mándame ese log.

## Auditoría de reglas (revisión manual + parser; pruebas escritas en `tests-rules/rules.test.mts`, sin ejecutar)
Corregido: `tasks` (el autor podía poner un `dueDate`/`isShared` inválido al editar), `forest` (la posición vive solo en el ID `x_y`; se eliminó `string()` por no poder verificar su disponibilidad), `users` (`consentAt` solo con hora del servidor).
Casos cubiertos por pruebas: sin sesión, correo sin verificar, parejas ajenas, chat (remitente/destinatario), crear/unirse/cerrar pareja, manipulación de `coupleId`, perfiles, borrado solo con pareja cerrada, cápsulas (fecha futura, par meta+cuerpo, lectura prematura, listado, inmutabilidad), bosque, recuerdos, tokens, tareas privadas/compartidas, horarios/ajustes, hitos/planes, diario, colecciones heredadas.
**Riesgos aceptados** (documentados): código de pareja sin límite de intentos (10 caracteres ≈ 8×10¹⁴); cualquier miembro puede cerrar la pareja y borrar datos compartidos (así funciona "desvincular"); `schedules` solo valida días, no el contenido de cada día; los tokens de `devices` no validan el formato de cada token.

## Configuración (qué falta y qué es opcional)
| Elemento | ¿Imprescindible? |
|---|---|
| `.env` con 5 variables de Firebase | **Sí** para usar la app (sin él Auth/Firestore no inician) |
| Proyecto Firebase Spark + Auth correo/clave + Firestore + reglas publicadas | **Sí** |
| Identificador `com.tuorg.nido` | Solo antes de `google-services.json`/primer build/widgets iOS; **no** para desarrollo ni `expo export` |
| `google-services.json` | Solo para avisos remotos en Android; ahora **opcional** para exportar/compilar (`app.config.js`) |
| `eas init` (projectId) + credencial FCM | Solo para avisos remotos |
| `.firebaserc` (`nido-jeda`) | Es un ejemplo: cámbialo con `firebase use --add` |
Sin nada de lo opcional funcionan: cuentas, vinculación, chat y todos los datos sincronizados, cápsulas, bosque, recuerdos, y los recordatorios **locales**.

## Dependencias / vulnerabilidades
`minimatch` 10.x (DoS por amplificación, GHSA-g3hv-75wg-m249, afecta `>=7 <11.0.1`) llegaba por `expo → @expo/fingerprint`, herramienta de **compilación** (no se empaqueta en la app). Solución sin romper SDK 58: `overrides` de `@expo/fingerprint → minimatch ^11.0.1` (API compatible; verificado ejecutando `createFingerprintAsync`). Sin `audit fix --force`, sin degradar Expo.
Añadidas (dev): `eslint`, `eslint-config-expo`, `@firebase/eslint-plugin-security-rules`.

## Auditoría funcional: fallos reales encontrados y corregidos
1. **Registro**: carrera entre el formulario y la recreación automática del perfil (podía dejar el nombre como el correo y mostrar error de permisos). Ahora se pausa la recreación durante el registro; el correo de verificación ya no tumba el registro.
2. **Desvincular/eliminar**: los errores se perdían porque las pantallas se remontan; ahora se muestran (`useUnlinkError`).
3. **Datos corruptos/heredados**: cápsulas, hitos y tareas inválidos se filtran en vez de provocar un cierre de la app; el bosque ignora documentos que no son casillas.
4. `useQuery`: ya no mezcla datos de una consulta con otra al cambiar de fecha/orden.

## Requiere dispositivo físico (no verificado)
Permisos y entrega de notificaciones locales y remotas; widgets; flujo con dos cuentas en tiempo real; sincronización con desconexión; build nativo.

## Pasos manuales inevitables
Ver `FINAL_SETUP.md` (secciones 3–6) y ejecutar **`npm run test:rules`** en tu PC.

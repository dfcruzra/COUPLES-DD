# CAMBIOS_REALIZADOS

## Resumen
Nido pasó a una arquitectura **100 % Spark**: Firebase Auth + Firestore + notificaciones locales + Expo Push cliente→servicio. Eliminados Cloud Functions, Scheduler, Storage, fotos y economía del bosque. Se conservó el diseño y las funciones restantes.

## Archivos
**Eliminados:** `functions/` (código, lib compilada, package.json, .env), `storage.rules`, `src/lib/upload.ts`, `src/lib/push.ts`, `.env` (credenciales del usuario; no se incluye en el ZIP), y documentos obsoletos: FINAL_PROGRESS, AUDIT_REPORT, BACKEND_SETUP, FIREBASE_SETUP, PUSH_SETUP, SECURITY_REPORT, TEST_REPORT, RUN_NIDO, RELEASE_GUIDE, TROUBLESHOOTING, ARCHITECTURE.
**Creados:** `src/lib/{invite,pairing,flags,prefs,reminders,useReminders,notify}.ts`, `FINAL_SETUP.md`, `CAMBIOS_REALIZADOS.md` (README y WIDGETS_SETUP reescritos/ajustados).
**Modificados:** `firestore.rules` (reescritas), `firestore.indexes.json`, `firebase.json`, `package.json`, `package-lock.json`, `app.json`, `.env.example`, `.gitignore`, `.easignore`, `scripts/doctor.mjs`, `__tests__/logic.test.mts`, `tests-rules/rules.test.mts`, `src/lib/{firebase,auth,couple,data,forest,session,content}.ts(x)`, `src/components/Link.tsx`, y pantallas: layout `(app)`, chat, bosque, inicio, calendario(sin cambios), recuerdos, cápsula, ajustes, horarios, registro, más.

## Funcionalidades
- **Conservadas:** registro, login, logout, recuperar clave, verificación de correo, vinculación por código, chat y pulsos, calendario/festivos/uniformes, horarios, tareas, modo calma, diario, planes, hitos, juegos, widgets, perfil y ajustes.
- **Simplificadas:** *Bosque* (plantar gratis con nota opcional, 24 casillas, sin monedas/precios/ampliaciones/recompensas). *Álbum* (solo texto: título, fecha, descripción). *Cápsula* (texto + fecha, ahora protegida por reglas).
- **Eliminadas:** fotos/galería/subida, Firebase Storage, monedas y economía, Cloud Functions y triggers, `expo-image-picker`, `expo-image`.

## Arquitectura
- Vincular pareja sin servidor: `couples/{código de 10 caracteres}`; crear/unirse/cerrar validados por reglas (`members`, `closed`). Perfil enlaza solo a parejas de las que ya soy miembro.
- Cápsula: `capsules` (metadatos) + `capsuleBodies` (texto). Lectura del cuerpo: autor, o pareja con `unlockDate <= request.time` (servidor); sin `list` para la pareja; inmutable.
- Bosque: un doc por casilla `forest/{x_y}`.
- Tokens push: `couples/{id}/devices/{uid}` (cada quien escribe el suyo).
- Desvincular/eliminar: cierre + borrado por cada integrante + último borra la pareja; eliminar cuenta con reautenticación.

## Seguridad
Reglas nuevas: sin accesos abiertos; correo verificado; aislamiento por pareja; validación de campos/tamaños; `request.time` del servidor para `createdAt` y cápsulas; datos privados (tareas privadas); borrado solo del autor o con pareja cerrada; colecciones heredadas denegadas. Se elimina la dependencia de funciones que antes escribían `coupleId`, bosque y `unlocked`.

## Notificaciones
- Locales (planificador puro y testeado, IDs estables, ≤60, horizonte 7 días, preferencias por categoría): mensaje del día, resumen 6:30, aviso 20:00 de mañana, turnos, tareas con fecha, hitos, cápsulas de la pareja.
- Remotas (cliente→Expo Push): mensajes, pulsos, horario actualizado, modo calma.
- Permisos con manejo de denegado, canal Android, tokens por pareja/dispositivo, limpieza al cerrar sesión.

## Dependencias
- **Eliminadas:** `expo-image-picker`, `expo-image` (+ todo `functions/`: firebase-admin, firebase-functions, etc.). `firebase/storage` y `firebase/functions` ya no se importan.
- **Añadidas:** ninguna. **Conservadas:** `expo-crypto` (códigos aleatorios seguros, antes solo para nombres de archivo), `expo-device`, `expo-constants`, `expo-notifications`, `expo-widgets`, `@expo/ui`, `colombian-holidays`, `firebase` y el resto sin cambios de versión.

## Pruebas realizadas (resultados reales)
| Prueba | Resultado |
|---|---|
| `tsc --noEmit` (TypeScript estricto) | ✅ sin errores (reverificado en la segunda ronda) |
| `npm test` (13 pruebas: tiempo, uniformes, festivos, bosque, códigos, planificador de recordatorios, hitos, contraste) | ✅ 13/13 |
| `expo export` Android (Metro + Hermes) | ✅ bundle generado |
| `expo export` iOS | ✅ bundle generado |
| `expo config` | ✅ válido |
| Búsqueda de residuos (Storage/Functions/image-picker/monedas) en `src`, config y reglas | ✅ solo comentarios descriptivos |
| `npm run doctor` | ✅ ejecuta; avisos esperables (sin .env, sin EAS, sin CLIs) |

## NO ejecutado (limitaciones del entorno)
- **Reglas de Firestore en emulador:** el emulador requiere descargar su JAR desde Google, bloqueado aquí. `tests-rules/rules.test.mts` está reescrito (≈25 casos: aislamiento, vinculación, cierre, cápsulas, bosque, tokens) pero **no se ejecutó**. Las reglas se revisaron a mano; **corre `npm run test:rules` antes de usarlas con datos reales** (puede haber ajustes de sintaxis o de límite de llamadas `get()`).
- Pruebas en dispositivo real (notificaciones locales/remotas, widgets, flujo completo con dos cuentas), Firebase real, compilación nativa (`eas build`/Gradle/Xcode), `npx expo install --check` (requiere red a Expo).

## Limitaciones pendientes
Sin límite de intentos para el código de pareja; avisos remotos de mejor esfuerzo y no en iOS gratis; recordatorios locales caducan a los 7 días sin abrir la app; datos huérfanos si la pareja nunca limpia su parte; datos de la versión anterior no migrados; `npm audit` reporta avisos en dependencias transitivas (no se forzaron actualizaciones).

---
## Segunda ronda (auditoría de lint, reglas y configuración)
Detalle completo en `AUDIT_REPORT.md`. Resumen: lint 0/0, npm audit 0 vulnerabilidades (override de `minimatch`), `app.config.js` (google-services opcional), bosque sin coordenadas en datos, reglas endurecidas + pruebas ampliadas, script `test:rules` con diagnóstico, registro/desvinculación más robustos, filtros de datos corruptos. **Las reglas siguen sin ejecutarse en el emulador.**

# COUPLES 🤍

Espacio personal y compartido para Android e iOS. Incluye diario, calendario colombiano, horarios, tareas, recuerdos, planes, hitos y cápsulas. Al vincular dos cuentas se habilita el espacio compartido con chat, pulsos, bosque y juegos. Firebase Auth y Firestore funcionan con el plan Spark; no se requieren Functions ni Storage.

## Desarrollo

Con Node.js 24, instala con `npm ci`. Copia `.env.example` a `.env` y completa los valores de Firebase según [FIREBASE_SETUP.md](FIREBASE_SETUP.md). Ejecuta `npx expo start --go` para una prueba en Expo Go compatible con SDK 58, o `npm run dev-client` para una compilación de desarrollo ya instalada.

```sh
npm run check             # TypeScript, ESLint, reglas y unitarias
npm run test:rules       # Auth y Firestore locales: Java 21 y firebase-tools
npm run bundle:android
npm run bundle:ios
```

- [Paso a paso en PowerShell: APK, AAB e iPhone](RELEASE_WINDOWS.md)
- [Configuración manual pendiente](FINAL_SETUP.md) y [checklist de tiendas](STORE_CHECKLIST.md)
- [Compilación e instalación](BUILD_GUIDE.md)
- [Arquitectura](ARCHITECTURE.md) y [seguridad](SECURITY.md)
- [Auditoría](AUDIT_REPORT.md), [pruebas](TEST_REPORT.md) y [cambios](CHANGELOG.md)

Diseñado y desarrollado por Daniel Cruz, NovaWeb Studio. Desde Colombia, para el mundo.

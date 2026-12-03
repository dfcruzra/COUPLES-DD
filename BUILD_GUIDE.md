# Compilación e instalación de COUPLES

Para comandos exactos en Windows, sigue [RELEASE_WINDOWS.md](RELEASE_WINDOWS.md).

Instala con `npm ci` en Node 24. Los bundles `npm run bundle:android` y `npm run bundle:ios` verifican Metro, **no** generan APK, AAB ni IPA. `npx expo prebuild --no-install` genera los proyectos nativos; tampoco los firma.

## Android

- **Dispositivo de desarrollo:** con Java/Android SDK, usa `npx expo run:android`. El perfil EAS `development` genera un APK de desarrollo que usa Metro. El perfil `preview` genera un APK interno autónomo.
- **EAS:** ejecuta `npx eas-cli@latest login` y `npx eas-cli@latest init` (o enlaza el proyecto existente). Configura las variables públicas Firebase en el entorno `preview` o `production`, según el perfil. Para push, registra la app Android con el mismo package y configura FCM desde tus propias cuentas.
- **APK interno:** `npx eas-cli@latest build -p android --profile preview`.
- **Google Play (AAB):** `npx eas-cli@latest build -p android --profile production`. Requiere firma de publicación. No se publica ni se habilita un plan pago desde este proyecto.

## iOS

- Usa macOS con Xcode para un simulador, o el perfil `development-simulator` en EAS. Un binario de simulador no instala en un iPhone.
- La distribución interna, TestFlight y App Store requieren la firma y aprovisionamiento correspondientes desde tu cuenta de Apple. Para un binario firmado: `npx eas-cli@latest build -p ios --profile preview` (dispositivos registrados) o `--profile production` (distribución).
- Se conservan `com.tuorg.nido` y el esquema `nido` por compatibilidad. Antes de registrar por primera vez en tiendas, valida si los identificadores son los definitivos. No los cambies si ya existen instalaciones que necesitas actualizar.

No arranques un build externo sin revisar la disponibilidad y cuota de tu cuenta. No hay credenciales ni instaladores preconfigurados en el repositorio.
## Comprobaciones sin cuentas

`npm run release:check` valida configuración local antes de compilar. `--store` comprueba los identificadores y `--store-links` también valida las URLs públicas. EAS ejecuta el preflight antes de instalar dependencias. Forzar valores ficticios solo está permitido con `--ci` fuera de un build EAS.

La rama candidata ejecuta el workflow nativo al abrir su PR público (sin subir artefactos). Después de integrar el workflow, en GitHub abre **Actions > COUPLES native smoke (demo) > Run workflow** y selecciona plataforma. Genera candidatos con configuración ficticia y firma de prueba Android, y un `.app` de simulador iOS sin firma personal. No activa EAS, no toca Firebase, no sirve para iniciar sesión real y no publica en tiendas.

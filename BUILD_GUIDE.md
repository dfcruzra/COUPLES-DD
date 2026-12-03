# Compilación e instalación de COUPLES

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

# COUPLES: de Windows a tus dos celulares

Usa una cuenta de prueba y un Firebase Spark de prueba primero, especialmente si el proyecto actual ya tiene usuarios. Puedes usar el mismo proyecto existente si todavía no hay datos reales y sabes que las reglas solo afectarán tus pruebas. No hagas el despliegue de reglas durante la prueba de un binario viejo.

## 1. Obtener el código y decidir el identificador

Abre PowerShell. Si todavía no tienes un clon de este repositorio:

```powershell
git clone --branch codex/couples-build-ready https://github.com/dfcruzra/COUPLES-DD.git COUPLES-DD
Set-Location COUPLES-DD
npm.cmd ci
```

Si ya tienes el repositorio, no vuelvas a clonarlo. En esa carpeta, salva tus cambios locales y usa `git fetch origin` y `git switch --track origin/codex/couples-build-ready` la primera vez. Si la rama ya existe en tu PC, usa `git switch codex/couples-build-ready` y `git pull --ff-only`. Después de fusionar el PR trabaja en `main` actualizado.

- **Prueba aislada:** puedes dejar `com.tuorg.nido`.
- **Primera publicación:** si todavía no existen IDs registrados ni un proyecto EAS enlazado, elige uno nuevo que controles. La propuesta es `com.novawebstudio.couples`; comprueba su disponibilidad en tus cuentas antes de adoptarlo:

```powershell
npm.cmd run native:id -- com.novawebstudio.couples
git add app.json
git commit -m "Fija el identificador de distribución de COUPLES"
```

- **Si ya tienes IDs en Expo, Apple o Play:** conserva los exactos de esas cuentas. No uses el comando para sustituirlos. Si difieren de lo que hay en el repo, alinea deliberadamente `android.package` y `ios.bundleIdentifier` en `app.json`. Si ya existe una app publicada, reutiliza la misma clave de carga de Google y los registros de Apple. El cambio de ID o firma no actualiza una app ya instalada. No cambies `slug` ni `scheme` solo por la marca; el nombre visible ya es COUPLES.

## 2. Firebase Spark: Auth, Firestore y variables

1. En Firebase Console, abre el proyecto correcto. En **Authentication > Sign-in method**, habilita **Email/Password**; en **Firestore Database** crea o selecciona la base por defecto. No habilites Blaze, Functions ni Storage.
2. En **Project settings > General > Your apps**, selecciona o crea una app **Web**. Copia sus valores del SDK cliente. En el repo:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Pega cada valor de la app Web en estas claves, sin copiar el objeto JavaScript:

| Clave en `.env` | Campo en Firebase |
| --- | --- |
| `EXPO_PUBLIC_FB_API_KEY` | `apiKey` |
| `EXPO_PUBLIC_FB_AUTH_DOMAIN` | `authDomain` |
| `EXPO_PUBLIC_FB_PROJECT_ID` | `projectId` |
| `EXPO_PUBLIC_FB_SENDER_ID` | `messagingSenderId` |
| `EXPO_PUBLIC_FB_APP_ID` | `appId` de Web |

Deja `COUPLES_ENABLE_REMOTE_PUSH=0` en las primeras pruebas. No necesitas los archivos nativos de Firebase para Auth/Firestore ni para recordatorios locales.

3. Verifica y aplica las reglas **solo en tu proyecto de pruebas**, sustituyendo el texto por su ID exacto (debe coincidir con `.env`):

```powershell
npm.cmd run release:check
npx.cmd firebase-tools@15.38.1 login
npx.cmd firebase-tools@15.38.1 projects:list
$ProjectId = 'TU-ID-EXACTO-DE-PRUEBAS'
npx.cmd firebase-tools@15.38.1 deploy --only firestore:rules,firestore:indexes --project $ProjectId
```

Confirma `Deploy complete!` y el ID impreso por Firebase. En producción coordina reglas e instalación: versiones anteriores no hacen los nuevos lotes de vinculación. No uses el alias antiguo por accidente. [Documentación Firebase](https://firebase.google.com/docs/rules/manage-deploy).

## 3. Prueba primero sin firma de tiendas

Con PC y teléfonos en la misma Wi‑Fi:

```powershell
npx.cmd expo start --go
```

Escanea con Expo Go en Android y con Cámara en el iPhone. Si la red no permite el acceso: `npx.cmd expo start --go --tunnel`. Necesitas una versión de Expo Go compatible con SDK 58; si la que puedes instalar no lo soporta, usa la compilación de desarrollo o interna. Expo Go no instala una app independiente y no valida widgets ni push remoto.

Haz esta prueba con **dos correos de prueba**: verifica ambos correos; A entra sin pareja y crea una nota o tarea privada; B se vincula con el código; revisan que la nota no se comparta; cierran sesión desde Vinculación y Ajustes, con y sin red; vuelven a entrar; A se separa y B completa el cierre; confirma que la nota privada permanece. Prueba eliminar una cuenta desechable desde Ajustes, no la principal.

## 4. APK Android directo sin EAS (opción de prueba)

Instala Android Studio, Java 21 y abre el **SDK Manager**. Asegúrate de tener SDK Platform 36, Build Tools 36, Platform-tools, NDK (Side by side) 27.1.12297006 y CMake 3.22.1. Si Gradle solicita una versión adicional, instálala desde SDK Manager. Usa la ruta real de Android SDK que muestra Studio:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path"
java -version
npm.cmd run release:check -- --android
npx.cmd expo prebuild --platform android --no-install
Push-Location android
.\gradlew.bat :app:assembleRelease
Pop-Location
```

Copia `android\app\build\outputs\apk\release\app-release.apk` al teléfono e instálalo o conecta el móvil con depuración USB y usa `adb install -r android\app\build\outputs\apk\release\app-release.apk`. Este APK autónomo usa el Firebase de `.env` y la firma de prueba del proyecto generado; no es de tienda. Si Android rechaza una actualización por firma diferente, no borres una instalación con datos pendientes de sincronizar. Usa la firma original, o verifica los datos y desinstala la versión de prueba antes de pasar a la definitiva.

Si cambias un identificador después de haber generado las carpetas nativas, regenera con `npx.cmd expo prebuild --clean --platform android` **solo si no hiciste cambios manuales dentro de `android/`**.

## 5. Expo/EAS: APK firmado e IPA interno en iPhone

Puedes hacerlo desde Windows. Desde el repo:

```powershell
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest whoami
npx.cmd eas-cli@latest init
npx.cmd eas-cli@latest project:info
npx.cmd eas-cli@latest env:push preview --path .env
npx.cmd eas-cli@latest env:list preview
```

Elige la cuenta/proyecto EAS correcto; si ya existe el proyecto, enlázalo en vez de duplicarlo (puedes usar `init --id` con su UUID). Revisa el cambio de `extra.eas.projectId` y `owner` si se agregó. Guarda y comparte **solo los cambios públicos necesarios en `app.json`**; nunca `.env`. `env:push` solo se usa aquí para el archivo de coordenadas públicas, no para claves privadas. Si ya hay variables, no uses `--force` a ciegas. [CLI de Expo](https://docs.expo.dev/eas/cli/).

**Android:** `npx.cmd eas-cli@latest build --platform android --profile preview`. Para una primera firma de prueba, EAS puede generar la clave con tu consentimiento. Si ya tienes una app publicada, usa sus credenciales correspondientes. Abre en Android el enlace del build y descarga el APK. Esto no requiere cuenta de Play Console.

**iPhone independiente (Apple Developer activo):**

```powershell
npx.cmd eas-cli@latest device:create
npx.cmd eas-cli@latest build --platform ios --profile preview
```

Abre desde el iPhone el enlace/QR de registro de EAS, registra el dispositivo y elige tu Apple Developer Team cuando se solicite. El perfil `preview` firma una distribución interna ad hoc; el iPhone debe estar incluido en el perfil. El widget añade el ID `<ios.bundleIdentifier>.ExpoWidgetsTarget` y App Group `group.<ios.bundleIdentifier>`; comprueba que los permisos se asignen a ambos targets. En un ID Apple con push ya configurado, no dejes que Expo sincronice y cambie capacidades por accidente: revisa la configuración o ejecuta temporalmente `$env:EXPO_NO_CAPABILITY_SYNC = '1'` con perfiles ya válidos. [Distribución interna](https://docs.expo.dev/build/internal-distribution/) · [Capacidades iOS](https://docs.expo.dev/build-reference/ios-capabilities/).

Con Apple Developer inactivo, desde Windows no puedes generar un IPA instalable por esta vía. Expo Go compatible sigue sirviendo para lógica básica. `preview-simulator` genera para **simulador en Mac**, no para el iPhone.

## 6. Candidatos de tienda

1. Configura las URLs públicas de privacidad, eliminación y soporte en `.env`; deben funcionar fuera de la app. Si el proyecto de producción es distinto, crea un `.env.production.local` **ignorado por Git** con sus cinco valores y las tres URLs. Nunca uses el proyecto de pruebas en la tienda.
2. Valida configuración y agrega las variables al entorno EAS correcto. Si usas `.env.production.local`, ejecútalo explícitamente:

```powershell
node --env-file=.env.production.local scripts/release-preflight.mjs --store-links
npx.cmd eas-cli@latest env:push production --path .env.production.local
```

Si producción usa tu `.env` actual, cambia esas dos órdenes por `npm.cmd run release:check -- --store-links` y `npx.cmd eas-cli@latest env:push production --path .env`.

3. Si ya publicaste, sincroniza antes el número remoto de compilación para que sea superior al último enviado. En una app nueva, déjalo incrementar automáticamente según el perfil.

```powershell
npx.cmd eas-cli@latest build --platform android --profile production
npx.cmd eas-cli@latest build --platform ios --profile production
```

**Play Console:** el AAB se sube a un track de pruebas; no se instala directamente tocándolo. Crea la ficha, configura Play App Signing, tus declaraciones y el enlace web de eliminación. Para la primera subida, usa la consola manualmente. Si tu cuenta personal se abrió después del 13 de noviembre de 2023, comprueba el requisito de prueba cerrada (12 inscritos durante 14 días continuos antes de solicitar producción). [Play Console](https://support.google.com/googleplay/android-developer/answer/14151465?hl=es).

**App Store Connect:** crea la ficha con el Bundle ID correcto. El build de tienda se sube a TestFlight antes de publicación. Desde Windows, usa `npx.cmd eas-cli@latest submit --platform ios` y elige el build iOS recién generado, no `--latest` si hay varios. Gestiona los testers y su revisión en App Store Connect. Comprueba que el build use Xcode 26/iOS SDK 26 o posterior y completa privacidad, clasificación y notas de revisión. No se publica automáticamente por ejecutar un build. [SDK requerido por Apple](https://developer.apple.com/la/support/upcoming-requirements/requirement-20260428a/) · [Guía Expo Submit](https://docs.expo.dev/deploy/submit-to-app-stores/).

4. Completa [el checklist de políticas y soporte](STORE_CHECKLIST.md) antes de enviar a revisión. No confíes en la simple existencia de las tres URLs: deben ser reales y operativas.

## Push opcional, después de probar instalación

Los recordatorios locales funcionan con `0`. Para avisos entre cuentas, cambia `COUPLES_ENABLE_REMOTE_PUSH=1` en el entorno EAS correspondiente. En Android, registra el package definitivo en Firebase, provisiona las credenciales **FCM v1** dentro de EAS y sube el `google-services.json` como variable de tipo **File** `GOOGLE_SERVICES_JSON` en ese entorno. En iOS, configura la clave de APNs y vuelve a compilar. No publiques ninguna clave de servicio ni la envíes al chat. [Configuración push de Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/).

## Qué traer de vuelta al chat

- Salida final de `npm.cmd run release:check` (y de `--store-links` para tiendas), sin mostrar el archivo `.env`.
- ID del Firebase de pruebas/producción y confirmación de Auth, Firestore y reglas desplegadas al proyecto correcto. El **Project ID** sí se puede compartir.
- Los dos identificadores nativos elegidos y proyecto/propietario de Expo (`project:info`, o su URL). Indica si la cuenta Apple Developer está activa y si ambos teléfonos pasan las pruebas.
- Enlaces o IDs de los builds EAS, plataforma/perfil y primer error si falla. En errores comparte solo el bloque relevante y oculta claves, contraseñas, códigos, UDID, tokens y datos de firma. No envíes .p8, .jks, .p12, perfiles de aprovisionamiento ni cuentas de servicio.

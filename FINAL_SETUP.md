# FINAL_SETUP — Nido (100 % gratuito, sin servidor propio)

Guía para continuar desde cero. Marcado **[UNA VEZ]** = se hace solo la primera vez. **[SIEMPRE]** = para ejecutar la app cada día.

## 0. Cómo funciona (en 5 líneas)
- Cuentas: **Firebase Authentication** (correo + clave). Datos: **Cloud Firestore** plan **Spark** (gratis, sin tarjeta). No hay Cloud Functions, Scheduler ni Storage.
- Toda la lógica (vincular pareja, cápsulas, desvincular) la validan las **reglas de Firestore** (`firestore.rules`) con la hora del servidor.
- Recordatorios (uniforme, turnos, tareas, hitos, mensaje del día, cápsulas): **notificaciones locales** programadas en el teléfono.
- Avisos de tu pareja (mensajes, horarios, modo calma): la app de quien envía llama al servicio gratuito **Expo Push** (necesita un *development build*, ver 6).
- ⚠️ **No actualices el proyecto Firebase a Blaze.** Nada de lo que hay aquí lo necesita.

## 1. Requisitos previos [UNA VEZ]
- **Node.js 24 LTS** (22 funciona con aviso) — https://nodejs.org · **Git**.
- Cuenta de **Google** (Firebase) y cuenta gratuita de **Expo** (https://expo.dev).
- Un teléfono **Android** (recomendado) o iPhone. Para iPhone ver sección 7: los avisos remotos y widgets exigen Apple Developer (de pago).
- Para compilar en tu PC en vez de la nube: Android Studio (opcional).

## 2. Instalar [UNA VEZ]
```bash
cd nido
npm install
npm run doctor      # te dice qué falta; los ⚠️ se resuelven en los pasos siguientes
npm run check       # tipos + lint + lint de reglas + pruebas (no necesita Firebase)
```

## 3. Firebase (plan Spark) [UNA VEZ]
1. https://console.firebase.google.com → **Agregar proyecto** (sin Google Analytics, no hace falta). Déjalo en plan **Spark**.
2. **Configuración del proyecto → Tus apps → Web (`</>`)** → registra la app (sin Hosting) y copia el objeto `firebaseConfig`.
3. Copia `.env.example` a `.env` y rellena (este archivo NO se sube a Git):

| Variable | Valor de `firebaseConfig` |
|---|---|
| `EXPO_PUBLIC_FB_API_KEY` | `apiKey` |
| `EXPO_PUBLIC_FB_AUTH_DOMAIN` | `authDomain` |
| `EXPO_PUBLIC_FB_PROJECT_ID` | `projectId` |
| `EXPO_PUBLIC_FB_SENDER_ID` | `messagingSenderId` |
| `EXPO_PUBLIC_FB_APP_ID` | `appId` |

   (Ya no existen `STORAGE_BUCKET` ni `REGION`; si las tienes en tu `.env` viejo, bórralas. Estas claves de cliente no son secretas; la seguridad está en las reglas.)
4. **Authentication → Método de acceso → Correo electrónico/contraseña → Habilitar.** La verificación de correo y la recuperación de clave usan las plantillas por defecto (Authentication → Plantillas, opcional personalizarlas).
5. **Firestore Database → Crear base de datos** → modo **producción** → región cercana (p. ej. `nam5`). **No habilites Storage.**
6. **Publicar reglas** (elige una):
   - Consola: Firestore → **Reglas** → pega el contenido de `firestore.rules` → **Publicar**.
   - CLI: `npm i -g firebase-tools` → `firebase login` → `firebase use --add` (elige tu proyecto; `.firebaserc` trae un ejemplo `nido-jeda`, cámbialo si no es el tuyo) → `npm run deploy:rules`.
   Hazlo de nuevo cada vez que cambie `firestore.rules`.
7. (No hay índices que crear: `firestore.indexes.json` está vacío a propósito.)

## 4. Identificador de la app (`com.tuorg.nido`) [UNA VEZ]
- **No es necesario** para: `npm run check`, `expo export`, Firebase Auth/Firestore (el SDK web usa solo las 5 variables de `.env`) ni el desarrollo del código.
- **Sí debes cambiarlo ANTES de**: (a) registrar la app Android en Firebase y bajar `google-services.json` (queda atado al paquete), (b) tu primer `eas build`, (c) compilar widgets de iOS (el grupo `group.<id>` se deriva de él). Después de publicar no se puede cambiar.
- Elige uno tuyo, en minúsculas, p. ej. `com.tunombre.nido`, y cámbialo en `app.json` (`android.package` e `ios.bundleIdentifier`). No lo cambié yo porque es tu decisión de identidad.

## 5. Android + avisos remotos [UNA VEZ]
1. Firebase → Configuración → **Agregar app → Android** con tu `android.package` → descarga **`google-services.json`** a la raíz (junto a `app.json`; está en `.gitignore`). `app.config.js` lo detecta solo si existe (o si EAS lo recibe como archivo secreto `GOOGLE_SERVICES_JSON`): por eso `expo export`/`expo config` ya no fallan sin él. Sin ese archivo la app compila y funciona, pero Android no podrá recibir avisos remotos (FCM).
2. `npm i -g eas-cli` → `eas login` → `eas init` (crea el proyecto en Expo y escribe `extra.eas.projectId` en `app.json`). **Sin esto no hay avisos remotos de tu pareja** (los recordatorios locales sí funcionan).
3. Credencial FCM (gratis): Firebase → Configuración → **Cuentas de servicio → Generar nueva clave privada** (JSON, **no lo subas a Git**) → `eas credentials` → Android → *Google Service Account Key for Push Notifications (FCM V1)* → sube ese JSON.

## 6. Development build y ejecución
**[UNA VEZ por cambio nativo]** Compilar el build de desarrollo (Expo Go no sirve para avisos remotos ni widgets):
```bash
eas build --profile development --platform android   # nube; la cuota gratuita de EAS es limitada (consulta expo.dev/pricing)
# o local, con Android Studio:  npx expo run:android
```
Instala el APK en el teléfono.

**[SIEMPRE]** Ejecutar:
```bash
npm run dev-client      # abre el servidor; escanea el QR desde la app Nido (dev build)
```
Compilación de distribución interna: `eas build --profile preview --platform android`. Publicar en tiendas no está incluido (Play Console es de pago único; App Store, anual).

## 7. iPhone
- Con cuenta Apple **gratuita** puedes instalar vía Xcode (Mac) con certificado de 7 días, pero **no** se pueden habilitar notificaciones push remotas (requiere Apple Developer Program, de pago). **Funcionan** los recordatorios locales.
- Avisos remotos y widgets en iOS: requieren Apple Developer Program (de pago) → fuera del alcance "100 % gratis". No se probó en iOS.

## 8. Probar de punta a punta (2 cuentas)
1. Registra la cuenta A → llega correo → verifica → **Crear pareja** → aparece un código de 10 caracteres.
2. En otro teléfono, cuenta B → verifica → **Unirme** con el código. Ambos entran solos.
3. Chat y pulsos (debe llegar aviso al otro teléfono con la app cerrada), horario (aviso al otro), modo calma.
4. Cápsula: crea una para **mañana**; la pareja ve "sellada" y no puede leerla. Cambiar la fecha del teléfono no la abre (decide el servidor).
5. Ajustes → Desvincular: la otra persona ve el aviso y borra su parte.

## 9. Notificaciones: qué esperar (honesto)
| Tipo | Cómo | Límites |
|---|---|---|
| Mensaje del día, resumen 6:30, aviso 20:00, turnos (10 min antes), tareas 8:00, hitos 9:00, cápsula abierta | **Locales**: se programan 7 días hacia adelante y se reprograman al abrir la app o al cambiar datos | Si no abres la app en >7 días se agotan. iOS guarda máx. 64 pendientes (usamos 60). En Android, ahorro de batería/Doze puede retrasar minutos u omitirlas; no usamos alarmas exactas |
| Mensaje, pulso, horario, modo calma de tu pareja | **Remotas** vía Expo Push, enviadas por la app del remitente | Mejor esfuerzo, sin reintentos. Requiere: dev build, `eas init`, credencial FCM, permiso concedido y dispositivo físico. Si el teléfono del otro está apagado/sin red, llega tarde o no llega. No funcionan en Expo Go (Android) ni iOS gratis |
- Cada categoría se activa/desactiva en **Ajustes → Notificaciones**. IDs estables: reprogramar no duplica.
- Si denegaste el permiso: Ajustes → *Abrir ajustes del teléfono*.
- Cápsulas: el aviso de apertura es local en el teléfono de tu pareja (lo programa cuando la app sincroniza); no es remoto.

## 9b. Widgets
Incluidos para Android e iOS (`expo-widgets`). Verificado aquí: tipos, empaquetado y `expo prebuild` (genera `NidoWidgetProvider.kt` en Android y el target `NidoWidget.swift` en iOS). **No verificado:** que se vean y actualicen en un teléfono (requiere development build). El widget **no muestra el texto de los mensajes**, solo "Mensaje de X". iOS: widgets requieren Apple Developer (de pago).

## 10. Límites del plan gratuito (verifica cifras actuales en firebase.google.com/pricing)
Spark (aprox.): 50 000 lecturas/día, 20 000 escrituras/día, 20 000 borrados/día, 1 GiB almacenado. Para una pareja es holgado. Las reglas con `get()` cuentan como lecturas. Si se excede la cuota, Firestore rechaza operaciones hasta el día siguiente (no cobra). Auth por correo: sin costo; los correos de verificación tienen cuota diaria.

## 11. Seguridad y riesgos conocidos (sin mentir)
- Las reglas aíslan parejas, exigen correo verificado y validan campos. Pasan el parser oficial de Firebase (`npm run lint:rules`), pero **no pude ejecutarlas en el emulador** (descarga bloqueada): ver `AUDIT_REPORT.md`. **Corre `npm run test:rules` en tu PC antes de usar datos reales** (Java 21+, `npm i -g firebase-tools`); el script diagnostica Java, puertos y sintaxis, e imprime `firestore-debug.log` si el emulador se cierra.
- **Código de pareja = ID del documento** (10 caracteres, ~8×10¹⁴ combinaciones). Sin servidor no hay límite de intentos: la fuerza bruta es teóricamente posible pero impracticable; el código solo sirve mientras la pareja tenga 1 miembro. Comparte el código solo con tu pareja.
- **Cápsulas**: el contenido está en `capsuleBodies`; las reglas lo entregan a la pareja solo si la hora del **servidor** ≥ fecha. El autor siempre puede leer la suya. Sellada = inmutable. El tamaño máximo es 5 000 caracteres.
- **Avisos remotos**: el API de Expo Push no pide credenciales; la app envía directo desde el cliente. Cualquiera de los dos miembros (únicos con acceso al token) podría enviar avisos falsos al otro. No hay secretos en el cliente.
- **Desvincular/eliminar sin servidor**: lo ejecuta la app. Cada integrante borra lo que ve; las cartas selladas del otro y sus tareas privadas las borra la otra persona en su turno. El último en salir borra el documento de la pareja. Si la otra persona nunca abre la app, quedan datos huérfanos (inaccesibles para terceros) que puedes borrar desde la consola de Firebase. Eliminar cuenta pide la clave (reautenticación); si falla tras borrar datos, reintenta.
- Datos creados con la versión anterior (monedas, fotos, cápsulas en `capsule`) **no se migran**: el bosque heredado se ignora, los recuerdos antiguos se muestran sin foto y las cápsulas antiguas no aparecen. Nada se borra de forma remota; límpialos desde la consola si quieres.
- `ITSAppUsesNonExemptEncryption=false` está declarado; revisa si aplica a tu publicación.

## 12. Problemas frecuentes
| Síntoma | Solución |
|---|---|
| `permission-denied` en todo | Reglas sin publicar (3.6) o correo sin verificar. Cierra sesión y entra de nuevo tras verificar |
| "Código inválido, o esa pareja ya está completa" | Revisa el código (sin 0/O/1/I/L) o que la pareja aún tenga 1 miembro |
| No llegan avisos de tu pareja | Falta `eas init`, credencial FCM, `google-services.json`, o permiso; usa dev build en teléfono físico; el otro debe haber abierto la app con permisos concedidos. Ajustes → Notificaciones muestra el motivo |
| No llegan recordatorios locales | Permiso denegado, ahorro de batería agresivo (Xiaomi/Huawei: permite autoinicio y sin restricciones), o la app no se abre hace >7 días |
| La cápsula no se abre en la fecha | Se abre a las 00:00 de Bogotá; la app reintenta cada minuto con la pantalla abierta. Reinicia la pantalla |
| `spawn ... hermesc EACCES` al exportar | `chmod +x node_modules/hermes-compiler/hermesc/*/hermesc` |
| `expo: Permission denied` | `chmod +x node_modules/.bin/*` o usa `npx expo ...` tras reinstalar (`npm install`) |
| `npm run doctor` marca ❌ .env | Paso 3.3 |
| `npm run test:rules`: emulador se cierra con código 1 | Mira lo que imprime el script: Java < 21 (instala Temurin 21+), puerto 8080/4400/4500/9150 ocupado, o error en `firestore-debug.log`. Envíame ese log si persiste |
| Aviso `android.googleServicesFile` al exportar | Ya no ocurre (`app.config.js`). Si lo ves, borra un `google-services.json` vacío |
| Error de Node/Expo versiones | Usa Node 24 LTS; no actualices dependencias a ciegas (`npx expo install --check`) |

## 13. Pasos manuales que NO pude hacer yo
Crear/configurar el proyecto Firebase, publicar reglas, `eas init`, credencial FCM, `google-services.json`, elegir el identificador, compilar el development build (aquí no hay Android SDK ni acceso a Gradle/Maven), probar en dispositivos reales, **correr `npm run test:rules` con el emulador**.

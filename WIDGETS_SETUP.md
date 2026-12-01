# WIDGETS_SETUP

Pasos para ti: **FINAL_SETUP.md → sección 6 (development build)**.

- **Tecnología:** `expo-widgets` (SDK 58) con vistas en `src/widgets/NidoWidget.ios.tsx` (SwiftUI vía `@expo/ui`) y `NidoWidget.android.tsx` (Jetpack Compose). Todo el código de la vista vive dentro de la función con la directiva `'widget'` (runtime aislado, sin imports ni constantes de módulo).
- **Configuración:** plugin `expo-widgets` en `app.json` (`enableAndroid: true`, tamaños iOS small/medium, Android 4×2). `npx expo prebuild` genera `NidoWidgetProvider` (Android) y `ExpoWidgetsTarget` (iOS): comprobado.
- **Datos:** `src/lib/widgetSync.ts` calcula uniforme hoy/mañana, horarios de ambos, aviso de modo calma y "Mensaje/Pulso de X" **sin contenido**. iOS recibe una línea de tiempo de 7 días; Android recibe una instantánea que se refresca al abrir/volver a la app o cuando cambian los datos.
- **Privacidad:** sin texto de mensajes; se vacía al cerrar sesión o eliminar cuenta (`clearWidget`).
- **Compilar/instalar:** development build (FINAL_SETUP sección 6), luego añadir el widget desde la pantalla de inicio. En Expo Go no existe (la app lo ignora sin fallar).
- **iOS:** requiere Mac o EAS + Apple Developer; el widget añade un *target* (`ExpoWidgetsTarget`) con su propio identificador de app, que EAS gestiona al compilar.
- **Estado:** compila y se genera el proyecto nativo (VERIFICADO AUTOMÁTICAMENTE). **PENDIENTE PRUEBA en dispositivo** (aspecto, tamaño y actualización).

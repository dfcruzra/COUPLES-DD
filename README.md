# Nido 💗 — app para parejas (Expo SDK 58 + Firebase Spark, 100 % gratuita)

Arquitectura **sin servidor propio**: React Native/Expo + Firebase Authentication + Cloud Firestore (plan Spark). Sin Cloud Functions, Scheduler, Storage ni servicios de pago.

| Documento | Para qué |
|---|---|
| `FINAL_SETUP.md` | **Guía principal**: instalar, configurar Firebase/Expo, ejecutar, probar, límites y problemas frecuentes |
| `CAMBIOS_REALIZADOS.md` | Qué cambió, dependencias, seguridad, pruebas reales y limitaciones |
| `AUDIT_REPORT.md` | Auditoría: lint, reglas, dependencias, configuración y riesgos |
| `WIDGETS_SETUP.md` | Widgets (iOS/Android) |

Scripts: `npm run doctor` (diagnóstico) · `npm run check` (tipos + lint + reglas + pruebas) · `npm run test:rules` (reglas en emulador, Java 21+) · `npm run deploy:rules` (publica reglas de Firestore).

Funciones: vinculación de pareja por código, calendario con festivos de Colombia y ciclo de uniformes, horarios, tareas, modo calma, chat y pulsos, bosque gratuito, diario, álbum de recuerdos (solo texto), cápsula del tiempo protegida por reglas, planes, hitos, juegos, recordatorios y avisos, widgets, desvinculación y eliminación de cuenta.

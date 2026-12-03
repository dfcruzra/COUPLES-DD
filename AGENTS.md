# COUPLES: trabajo técnico

- Usa Node 24, `npm ci`, `npm run check` y `npm run test:rules` con Java 21. Los tests solo usan `demo-nido`.
- Mantén Firebase Spark. No despliegues reglas, migres datos ni inicies builds que consuman cuota externa sin autorización.
- Conserva la separación entre `personal/{uid}` y `couples/{id}`. Valida cambios del lado servidor y añade regresiones.
- Conserva los identificadores técnicos de la app. Las credenciales, `.env` y binarios de firma no van al repo.
- No integres automáticamente en `main`. Documenta diferencias entre pruebas, bundles y validación en dispositivo.

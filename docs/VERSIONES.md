# Versiones de la app y cómo volver a una anterior

Cada vez que se publica un cambio, la app recibe un **número de versión** que se ve
al final de la pantalla de inicio, por ejemplo:

> Versión 214 · a1b2c3d · 2026-11-30 12:40

- **214** = cuántos cambios lleva la app (sube sola, de uno en uno).
- **a1b2c3d** = el código exacto de ese cambio.
- Fecha y hora de Colombia en que se publicó.

## Versiones importantes (códigos)

| Código | Qué trae |
|---|---|
| `6f550ac` | Servicio técnico completo y página del cliente |
| `21652a8` | Garantías, corregir faltantes, productos sin repetir |
| `6156c77` | Impresión de tickets de 58 mm |
| *(la más nueva)* | La que ves al final del inicio: aviso a Osman, galería, sin WhatsApp, enlace con resumen y fotos |

## Volver a una versión anterior (si algo sale mal)

Se hace desde el navegador, sin programar:

1. Entra a **github.com/AndresAgamez25/Rh-Tecnology** → pestaña **Actions**.
2. Elige **"Publicar en GitHub Pages"** (lista de la izquierda).
3. Toca **"Run workflow"** (botón gris a la derecha).
4. En **"Código de la versión a publicar"** escribe el código de 7 caracteres (por ejemplo `6156c77`):
   el de la tabla de arriba o el que viste al final de la pantalla de inicio.
5. Toca **Run workflow**. En ~1 minuto la app queda en esa versión.
6. En el celular, **cierra la app del todo y ábrela otra vez**.

Para volver a la más nueva: repite los pasos dejando **"Versión a publicar" vacío**.

## Lo que SÍ y lo que NO se devuelve

- ✅ **Sí se devuelve:** todo lo que ves y tocas (pantallas, botones, mensajes, impresión).
- ⚠️ **No se devuelve:** la **base de datos** (clientes, equipos, garantías). Esos datos
  siguen siendo los más recientes. Las versiones nuevas de la base solo **agregan** cosas
  (columnas y funciones nuevas), así que una versión vieja de la app sigue funcionando
  con la base nueva; simplemente no usa lo nuevo.
- Nunca se pierden datos al cambiar de versión.

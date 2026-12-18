# Fase 49: pedidos offline del día

## Instalación
1. Ejecutar `supabase/2026-12-18-fase49-pedidos-vigentes.sql` en SQL Editor de Supabase.
2. Publicar los archivos del proyecto. Incluye package-lock.json.
3. Abrir o recargar la aplicación para instalar la nueva versión.

## Comportamiento
- La cola descarta silenciosamente pendientes cuya fecha original no pertenece al día actual de Colombia, incluso registros antiguos sin fecha verificable.
- Se aplica en /cliente, QR y /mesas. No crea pedidos anulados ni modifica registros históricos.
- Los pedidos nuevos conservan un UUID y created_at desde el primer intento.
- Antes del reenvío se consulta ese ID. Si ya fue recibido, no se vuelve a insertar.
- Supabase valida la fecha en INSERT. No afecta ediciones ni cambios de fecha de registros existentes.
- Los navegadores deben cargar la versión actualizada para limpiar colas antiguas: el servidor no puede deducir la fecha original de una versión vieja que no la envía.

## Verificación
8 pruebas de fecha/cola pasaron: límite de medianoche Colombia, fecha ausente, intento de cambiar fecha original, descarte sin red ni mensajes, pedido ya recibido y reenvío del mismo día. Build de producción correcto.
El SQL se entrega para ejecutar en el proyecto; no se ejecutó contra la base de producción desde esta sesión.

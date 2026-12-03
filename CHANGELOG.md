# Historial

## 0.1.4 ALFA — Escaneo manual y filtro de productos
- Solo registra una lectura por pulsación; ventana de 2.8 segundos y dos lecturas coincidentes.
- Solo formatos lineales con dígitos ASCII; excluye QR, códigos 2D, texto y enlaces. Conserva ceros iniciales y valida dígitos de control EAN/UPC-A/ITF-14.
- Exige geometría válida dentro del marco y muestra el motivo si no se confirma. Aplica a pendientes y consulta de precio.
- No modifica datos existentes. Incluye pruebas unitarias de reglas; pendiente prueba física de enfoque y geometría.

## 0.1.3 ALFA — Diagnóstico y recuperación de cámara
- Permiso de cámara explícito, refresco de permisos al volver a la app y acceso a Ajustes si está bloqueado.
- Vista previa con tamaño explícito, formatos de códigos configurados, confirmación de inicio y captura de errores nativos.
- Reintento de cámara y reinicio al volver al primer plano; aviso si no inicia en 12 segundos.
- Corrección experimental pendiente de confirmar en el dispositivo afectado. Sin cambios al almacenamiento local.

## 0.1.2 — Actualizador integrado
- Consulta de la última release pública de GitHub desde Inicio, automática y manual.
- Comparación del build nativo, descarga del APK con progreso y verificación de tamaño.
- Instalación mediante el instalador de Android y permiso explícito del usuario; no se instala silenciosamente.
- Conserva el paquete, la firma y las claves de almacenamiento. Pendiente prueba en dispositivo.

## 0.1.1 — Icono de Retail Scanner
- Nuevo icono de inicio de Android basado en la imagen aprobada, con versión adaptativa.
- Sin cambios de lógica, almacenamiento local ni firma.

## 0.1.0 — Android independiente
- Adaptación de las pantallas, datos, CODE128 y flujo de batches originales.
- Compilación y publicación mediante GitHub Actions y Gradle, sin EAS ni Expo Go.
- Firma privada mediante secretos de GitHub.
- Pendiente primera compilación, configuración de firma y pruebas en dispositivo.

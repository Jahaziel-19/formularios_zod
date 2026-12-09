# Validación de Formulario con Zod (`formularios_zod`)

Formulario web de registro que valida **nombre**, **correo electrónico** y **contraseña** utilizando **Zod**, con retroalimentación en tiempo real (`input` y `blur`) y validación completa al enviar.

## Reglas del esquema Zod

- **Nombre**: texto obligatorio, `trim()`, mínimo 3 caracteres y solo letras/espacios.
- **Correo electrónico**: texto obligatorio, `trim()` y formato válido de email.
- **Contraseña**: mínimo 6 caracteres, al menos una letra mayúscula y al menos un número.

## Archivos

- `index.html`: Formulario de registro con carga de Zod (`zod@3` UMD) y enlace a `app.js`.
- `styles.css`: Estilos con estados visuales de campo válido (`.is-valid`), inválido (`.is-invalid`) y banner de estado.
- `app.js`: Definición del esquema (`crearEsquemaRegistro`), validación individual en tiempo real (`validarCampoConZod`) y validación al envío (`validarFormularioConZod`).
- `app.test.js`: Pruebas unitarias con `node:test`.

## Uso y pruebas

Abre `index.html` en tu navegador (requiere conexión para cargar Zod desde jsDelivr CDN), o ejecuta las pruebas unitarias:

```bash
npm test
```

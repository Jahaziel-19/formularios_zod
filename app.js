/**
 * Construye el esquema de validación del formulario usando Zod.
 * @param {object} z Instancia de Zod (`window.Zod.z`).
 */
function crearEsquemaRegistro(z) {
  return z.object({
    nombre: z
      .string({ required_error: "El nombre es obligatorio." })
      .trim()
      .min(3, { message: "El nombre debe tener al menos 3 caracteres." })
      .regex(/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'-]+$/, {
        message: "El nombre solo puede contener letras y espacios.",
      }),
    correo: z
      .string({ required_error: "El correo electrónico es obligatorio." })
      .trim()
      .min(1, { message: "El correo electrónico es obligatorio." })
      .email({ message: "Ingresa un correo electrónico válido." }),
    password: z
      .string({ required_error: "La contraseña es obligatoria." })
      .min(6, { message: "La contraseña debe tener al menos 6 caracteres." })
      .regex(/[A-Z]/, {
        message: "La contraseña debe incluir al menos una letra mayúscula.",
      })
      .regex(/\d/, {
        message: "La contraseña debe incluir al menos un número.",
      }),
  });
}

/**
 * Valida un único campo usando su subesquema de Zod.
 * @param {object} schema
 * @param {"nombre"|"correo"|"password"} campo
 * @param {string} valor
 * @returns {string} Mensaje de error o cadena vacía si es válido.
 */
function validarCampoConZod(schema, campo, valor) {
  const fieldSchema = schema && schema.shape ? schema.shape[campo] : null;
  if (!fieldSchema) {
    return "";
  }

  const resultado = fieldSchema.safeParse(valor);
  if (resultado.success) {
    return "";
  }

  const primerError = resultado.error && resultado.error.issues && resultado.error.issues[0];
  return primerError ? primerError.message : "Valor inválido.";
}

/**
 * Valida todos los datos del formulario contra el esquema Zod.
 * @param {object} schema
 * @param {{ nombre: string, correo: string, password: string }} datos
 * @returns {{ valido: boolean, data?: object, errores: Record<string, string> }}
 */
function validarFormularioConZod(schema, datos) {
  const errores = {
    nombre: "",
    correo: "",
    password: "",
  };

  const resultado = schema.safeParse(datos);
  if (resultado.success) {
    return {
      valido: true,
      data: resultado.data,
      errores,
    };
  }

  const issues = (resultado.error && resultado.error.issues) || [];
  for (const issue of issues) {
    const campo = issue.path && issue.path[0];
    if (campo && Object.prototype.hasOwnProperty.call(errores, campo) && !errores[campo]) {
      errores[campo] = issue.message;
    }
  }

  return {
    valido: false,
    errores,
  };
}

/**
 * Inicializa el formulario en el navegador con validación en tiempo real y al enviar.
 */
function inicializarFormulario() {
  const form = document.getElementById("registro-form");
  const statusBanner = document.getElementById("status-banner");
  const inputNombre = document.getElementById("nombre");
  const inputCorreo = document.getElementById("correo");
  const inputPassword = document.getElementById("password");

  if (!form || !statusBanner || !inputNombre || !inputCorreo || !inputPassword) {
    return;
  }

  if (!globalThis.Zod || !globalThis.Zod.z) {
    statusBanner.textContent =
      "No se pudo cargar la biblioteca Zod. Verifica tu conexión a internet.";
    statusBanner.classList.remove("hidden");
    statusBanner.classList.add("is-error");
    return;
  }

  const registerSchema = crearEsquemaRegistro(globalThis.Zod.z);
  const campos = {
    nombre: inputNombre,
    correo: inputCorreo,
    password: inputPassword,
  };
  const tocados = new Set();

  function mostrarEstadoCampo(nombreCampo, mensaje) {
    const input = campos[nombreCampo];
    const errorEl = document.getElementById(`error-${nombreCampo}`);
    if (!input || !errorEl) return;

    errorEl.textContent = mensaje;
    input.classList.toggle("is-invalid", Boolean(mensaje));
    input.classList.toggle("is-valid", !mensaje && input.value.length > 0);
    input.setAttribute("aria-invalid", mensaje ? "true" : "false");
  }

  function actualizarBanner(mensaje, esError = false) {
    statusBanner.textContent = mensaje;
    statusBanner.classList.remove("hidden");
    statusBanner.classList.toggle("is-error", esError);
  }

  for (const [nombreCampo, input] of Object.entries(campos)) {
    input.addEventListener("input", () => {
      tocados.add(nombreCampo);
      const mensaje = validarCampoConZod(registerSchema, nombreCampo, input.value);
      mostrarEstadoCampo(nombreCampo, mensaje);
      statusBanner.classList.add("hidden");
    });

    input.addEventListener("blur", () => {
      tocados.add(nombreCampo);
      const mensaje = validarCampoConZod(registerSchema, nombreCampo, input.value);
      mostrarEstadoCampo(nombreCampo, mensaje);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const datos = {
      nombre: inputNombre.value,
      correo: inputCorreo.value,
      password: inputPassword.value,
    };

    const resultado = validarFormularioConZod(registerSchema, datos);

    for (const nombreCampo of Object.keys(campos)) {
      tocados.add(nombreCampo);
      mostrarEstadoCampo(nombreCampo, resultado.errores[nombreCampo]);
    }

    if (!resultado.valido) {
      actualizarBanner("Revisa los campos marcados antes de enviar el formulario.", true);
      return;
    }

    actualizarBanner(
      `¡Registro exitoso para ${resultado.data.nombre} (${resultado.data.correo})!`,
      false
    );
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", inicializarFormulario);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    crearEsquemaRegistro,
    validarCampoConZod,
    validarFormularioConZod,
    inicializarFormulario,
  };
}

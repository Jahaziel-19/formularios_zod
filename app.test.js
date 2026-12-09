const test = require("node:test");
const assert = require("node:assert/strict");
const {
  crearEsquemaRegistro,
  validarCampoConZod,
  validarFormularioConZod,
} = require("./app");

/**
 * Doble ligero compatible con la API encadenada de Zod v3 usada en app.js.
 */
function crearZodStub() {
  function crearStringSchema(opts = {}) {
    const reglas = [];
    let debeHacerTrim = false;

    const schema = {
      trim() {
        debeHacerTrim = true;
        return schema;
      },
      min(longitud, { message }) {
        reglas.push((val) => (val.length >= longitud ? null : message));
        return schema;
      },
      regex(patron, { message }) {
        reglas.push((val) => (patron.test(val) ? null : message));
        return schema;
      },
      email({ message }) {
        reglas.push((val) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? null : message));
        return schema;
      },
      safeParse(valor) {
        if (typeof valor !== "string") {
          return {
            success: false,
            error: { issues: [{ message: opts.required_error || "Requerido" }] },
          };
        }
        const procesado = debeHacerTrim ? valor.trim() : valor;
        for (const regla of reglas) {
          const msg = regla(procesado);
          if (msg) {
            return { success: false, error: { issues: [{ message: msg }] } };
          }
        }
        return { success: true, data: procesado };
      },
    };
    return schema;
  }

  return {
    string(opts) {
      return crearStringSchema(opts);
    },
    object(shape) {
      return {
        shape,
        safeParse(datos) {
          const issues = [];
          const data = {};
          for (const [clave, subesquema] of Object.entries(shape)) {
            const res = subesquema.safeParse(datos ? datos[clave] : undefined);
            if (!res.success) {
              for (const issue of res.error.issues) {
                issues.push({ path: [clave], message: issue.message });
              }
            } else {
              data[clave] = res.data;
            }
          }
          if (issues.length > 0) {
            return { success: false, error: { issues } };
          }
          return { success: true, data };
        },
      };
    },
  };
}

test("validarCampoConZod valida nombre, correo y password en tiempo real", () => {
  const schema = crearEsquemaRegistro(crearZodStub());

  assert.equal(validarCampoConZod(schema, "nombre", "Laura Gómez"), "");
  assert.match(validarCampoConZod(schema, "nombre", "La"), /al menos 3 caracteres/i);
  assert.match(validarCampoConZod(schema, "nombre", "Laura 123"), /solo puede contener letras/i);

  assert.equal(validarCampoConZod(schema, "correo", "laura@ejemplo.com"), "");
  assert.match(validarCampoConZod(schema, "correo", ""), /correo electrónico es obligatorio/i);
  assert.match(validarCampoConZod(schema, "correo", "invalido"), /correo electrónico válido/i);

  assert.equal(validarCampoConZod(schema, "password", "Clave123"), "");
  assert.match(validarCampoConZod(schema, "password", "abc"), /al menos 6 caracteres/i);
  assert.match(validarCampoConZod(schema, "password", "clave123"), /letra mayúscula/i);
  assert.match(validarCampoConZod(schema, "password", "Clavesegura"), /al menos un número/i);
});

test("validarFormularioConZod aprueba registros válidos y agrupa errores por campo", () => {
  const schema = crearEsquemaRegistro(crearZodStub());

  const ok = validarFormularioConZod(schema, {
    nombre: "  Laura Gómez  ",
    correo: "  laura@ejemplo.com  ",
    password: "Password1",
  });
  assert.equal(ok.valido, true);
  assert.equal(ok.data.nombre, "Laura Gómez");
  assert.equal(ok.data.correo, "laura@ejemplo.com");

  const fail = validarFormularioConZod(schema, {
    nombre: "A",
    correo: "mal",
    password: "123",
  });
  assert.equal(fail.valido, false);
  assert.ok(fail.errores.nombre);
  assert.ok(fail.errores.correo);
  assert.ok(fail.errores.password);
});

import { Schema, model } from "mongoose";

const UsuarioSchema = new Schema({
  // Información basica
  nombre: { type: String, required: true },
  apellido: { type: String, required: true },
  identificacion: { type: String, required: true, unique: true },
  rol: { type: String, enum: ["adm", "usr"], required: true, default: "usr" },

  // Login
  correo: { type: String, required: true, unique: true },
  clave: { type: String, required: true },

  // Seguridad
  session_status: { type: String, enum: ["active", "logged_out", "expired", "blocked"], default: "logged_out" },


  // Verificación de cuenta
  isVerifed: { type: Boolean, default: false },

  verification_code: { type: String, default: "" },                  // Código/token (ideal: hash)
  verification_expiresAt: { type: Date, default: null },               // Fecha/hora de vencimiento del código
  verification_verifiedAt: { type: Date, default: null },              // Fecha de verificación exitosa
  verification_attempts: { type: Number, default: 0 },  // Intentos realizados


  // Datos de la sesión
  session_token: { type: String, default: "" },           // p.ej. UUID o jti del JWT
  session_expires_at: { type: Date, default: null },        // cuándo caduca la sesión
  last_login_at: { type: Date, default: null },             // último login exitoso
  refresh_token_hash: { type: String, default: "" },

  otp: { type: String, default: "" },
  otp_expires: { type: Date, default: null },
  offline_code_hash: { type: String, default: "" },
  offline_code_expires: { type: Date, default: null },
  reset_token_hash: { type: String, default: "" },
  reset_expires: { type: Date, default: null },


  // Logica de negocio
  telefono: { type: String, default: "" },
  prestamosActivos: { type: Number, default: 0 },
  fechaRegistro: { type: Date, default: Date.now },
  estado: {
    type: String,
    enum: ["activo", "inactivo", "suspendido"],
    default: "activo",
  },
  multaAcumulada: { type: Number, default: 0 },
});

export const Usuario = model("Usuario", UsuarioSchema);

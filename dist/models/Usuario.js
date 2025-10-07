"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Usuario = void 0;
// models/usuario.model.ts
const mongoose_1 = require("mongoose");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const SALT_ROUNDS = 12;
const SessionSubSchema = new mongoose_1.Schema({
    refreshTokenHash: { type: String, required: true, index: true },
    userAgent: { type: String },
    ip: { type: String },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
}, { _id: true, timestamps: true });
const TokenSubSchema = new mongoose_1.Schema({
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
    usedAt: { type: Date },
    meta: { type: mongoose_1.Schema.Types.Mixed },
}, { _id: true, timestamps: true });
const UsuarioSchema = new mongoose_1.Schema({
    // TUS CAMPOS ORIGINALES
    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    identificacion: { type: String, required: true, unique: true, trim: true },
    clave: { type: String, required: true, select: false }, // HASH
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    telefono: { type: String, trim: true },
    prestamosActivos: { type: Number, default: 0 },
    fechaRegistro: { type: Date, default: Date.now },
    estado: { type: String, enum: ["activo", "inactivo", "suspendido"], default: "activo" },
    multaAcumulada: { type: Number, default: 0 },
    // COMPLEMENTOS DE AUTH/ROLES
    roles: { type: [String], default: ["user"] },
    isEmailVerified: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
    // MFA
    mfaEnabled: { type: Boolean, default: false },
    mfaType: { type: String, enum: ["totp", "email_otp", "sms_otp"], default: "totp" },
    mfaSecretEnc: { type: String }, // guarda cifrado
    backupCodes: { type: [String], default: [] }, // hashes de códigos de respaldo
    // SUBDOCS EMBEBIDOS (SIN TTL): REQUIEREN JOB DE LIMPIEZA
    sessions: { type: [SessionSubSchema], default: [] }, // refresh tokens
    emailVerifyTokens: { type: [TokenSubSchema], default: [] },
    passwordResetTokens: { type: [TokenSubSchema], default: [] },
    mfaTickets: { type: [TokenSubSchema], default: [] },
}, {
    timestamps: true,
    versionKey: false
});
// HOOKS: hash en save
UsuarioSchema.pre("save", async function (next) {
    if (!this.isModified("clave"))
        return next();
    const salt = await bcryptjs_1.default.genSalt(SALT_ROUNDS);
    this.clave = await bcryptjs_1.default.hash(this.clave, salt);
    next();
});
// HOOKS: hash en updates
UsuarioSchema.pre("findOneAndUpdate", async function (next) {
    const update = this.getUpdate() || {};
    const plain = update.clave ?? update.$set?.clave;
    if (!plain)
        return next();
    const salt = await bcryptjs_1.default.genSalt(SALT_ROUNDS);
    const hashed = await bcryptjs_1.default.hash(plain, salt);
    if (update.clave)
        update.clave = hashed;
    if (update.$set?.clave)
        update.$set.clave = hashed;
    next();
});
// MÉTODOS
UsuarioSchema.methods.compararClave = function (plain) {
    return bcryptjs_1.default.compare(plain, this.clave);
};
// Helpers de mantenimiento (opcionales)
UsuarioSchema.methods.purgeExpiredTokens = function () {
    const now = new Date();
    this.emailVerifyTokens = this.emailVerifyTokens.filter(t => !t.expiresAt || t.expiresAt > now);
    this.passwordResetTokens = this.passwordResetTokens.filter(t => !t.expiresAt || t.expiresAt > now);
    this.mfaTickets = this.mfaTickets.filter(t => !t.expiresAt || t.expiresAt > now);
    this.sessions = this.sessions.filter(s => s.expiresAt && s.expiresAt > now && !s.revokedAt);
    return this.save();
};
// Política: cap de sesiones/tokens para no “engordar” el doc
UsuarioSchema.methods.capArrays = function () {
    const cap = (arr, max) => (arr.length > max ? arr.slice(arr.length - max) : arr);
    this.sessions = cap(this.sessions, 10);
    this.emailVerifyTokens = cap(this.emailVerifyTokens, 5);
    this.passwordResetTokens = cap(this.passwordResetTokens, 5);
    this.mfaTickets = cap(this.mfaTickets, 5);
    return this;
};
exports.Usuario = (0, mongoose_1.model)("Usuario", UsuarioSchema);

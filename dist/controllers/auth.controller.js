"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const Usuario_1 = require("../models/Usuario");
class AuthController {
    constructor() {
        this.JWT_SECRET = process.env.JWT_SECRET || "9gufib9ufb9oub3fwouqa";
        this.RESET_TTL_MIN = 30; // minutos
        this.VERIFY_TTL_MIN = 60; // minutos
        this.SALT_ROUNDS = 12;
        // =================== LOGIN ===================
        this.login = async (req, res) => {
            try {
                const correo = String(req.body.correo || "").toLowerCase().trim();
                const clave = String(req.body.clave || "");
                if (!correo || !clave) {
                    res.status(400).json({ message: "Correo y clave son obligatorios." });
                    return;
                }
                const usuario = await Usuario_1.Usuario.findOne({ correo }).select("+clave");
                if (!usuario) {
                    res.status(401).json({ message: "Correo o clave incorrectos." });
                    return;
                }
                if (usuario.estado !== "activo") {
                    res.status(403).json({ message: "La cuenta no está activa." });
                    return;
                }
                const isMatch = await bcryptjs_1.default.compare(clave, usuario.clave);
                if (!isMatch) {
                    res.status(401).json({ message: "Correo o clave incorrectos." });
                    return;
                }
                usuario.lastLoginAt = new Date();
                await usuario.save();
                // payload mínimo
                const payload = {
                    id: usuario._id,
                    correo: usuario.correo,
                    nombre: usuario.nombre,
                    estado: usuario.estado,
                    roles: usuario.roles || ["user"],
                };
                // JWT (7 días como tenías)
                const token = jsonwebtoken_1.default.sign(payload, this.JWT_SECRET, { expiresIn: "7d" });
                res.status(200).json({
                    message: "Inicio de sesión exitoso",
                    usuario: this.sanitizeUser(usuario),
                    token,
                });
            }
            catch (error) {
                console.error("Error en login:", error);
                res.status(500).json({
                    message: "Error en login",
                    error: error instanceof Error ? error.message : error,
                });
            }
        };
        // =================== REGISTER ===================
        this.register = async (req, res) => {
            try {
                const { nombre, apellido, identificacion, correo, clave, telefono, } = req.body;
                if (!nombre || !apellido || !identificacion || !correo || !clave) {
                    res.status(400).json({ message: "Faltan campos obligatorios." });
                    return;
                }
                const correoNorm = String(correo).toLowerCase().trim();
                const existeCorreo = await Usuario_1.Usuario.findOne({ correo: correoNorm });
                if (existeCorreo) {
                    res.status(409).json({ message: "El correo ya está registrado." });
                    return;
                }
                const existeIdent = await Usuario_1.Usuario.findOne({ identificacion });
                if (existeIdent) {
                    res.status(409).json({ message: "La identificación ya está registrada." });
                    return;
                }
                // si NO usas hook pre('save') para hash, hasheamos aquí:
                const salt = await bcryptjs_1.default.genSalt(this.SALT_ROUNDS);
                const hash = await bcryptjs_1.default.hash(clave, salt);
                const usuario = await Usuario_1.Usuario.create({
                    nombre,
                    apellido,
                    identificacion,
                    clave: hash, // almacenar hash
                    correo: correoNorm,
                    telefono,
                    roles: ["user"],
                    isEmailVerified: false,
                    estado: "activo",
                    fechaRegistro: new Date(),
                });
                // Token de verificación (opcional)
                const raw = this.genRawToken();
                const tokenHash = this.hashToken(raw);
                usuario.emailVerifyTokens = usuario.emailVerifyTokens;
                usuario.emailVerifyTokens.push({
                    tokenHash,
                    expiresAt: this.nowPlusMinutes(this.VERIFY_TTL_MIN),
                    meta: { reason: "register" },
                });
                await usuario.save();
                // En dev, imprimimos el token de verificación
                console.log("VERIFY_EMAIL_TOKEN (RAW):", raw);
                res.status(201).json({
                    message: "Registro exitoso. Revisa tu correo para verificar la cuenta (modo dev: token en consola).",
                    usuario: this.sanitizeUser(usuario),
                });
            }
            catch (error) {
                console.error("Error en register:", error);
                res.status(500).json({
                    message: "Error al registrar",
                    error: error instanceof Error ? error.message : error,
                });
            }
        };
        // =================== VERIFY EMAIL ===================
        this.verifyEmail = async (req, res) => {
            try {
                const { token } = req.body;
                if (!token) {
                    res.status(400).json({ message: "Token requerido." });
                    return;
                }
                const tokenHash = this.hashToken(token);
                // buscar usuario que posea ese token en su array y no esté expirado/uso previo
                const usuario = await Usuario_1.Usuario.findOne({
                    emailVerifyTokens: {
                        $elemMatch: {
                            tokenHash,
                            $or: [{ usedAt: { $exists: false } }, { usedAt: null }],
                            expiresAt: { $gt: new Date() },
                        },
                    },
                });
                if (!usuario) {
                    res.status(400).json({ message: "Token inválido o expirado." });
                    return;
                }
                // marcar verificado y consumido
                usuario.isEmailVerified = true;
                usuario.emailVerifyTokens = (usuario.emailVerifyTokens || []).map((t) => t.tokenHash === tokenHash ? { ...t, usedAt: new Date() } : t);
                await usuario.save();
                res.status(200).json({ message: "Correo verificado correctamente." });
            }
            catch (error) {
                console.error("Error en verifyEmail:", error);
                res.status(500).json({
                    message: "Error al verificar correo",
                    error: error instanceof Error ? error.message : error,
                });
            }
        };
        // =================== FORGOT PASSWORD ===================
        this.forgotPassword = async (req, res) => {
            try {
                const correo = String(req.body.correo || "").toLowerCase().trim();
                if (!correo) {
                    res.status(400).json({ message: "Correo es requerido." });
                    return;
                }
                const usuario = await Usuario_1.Usuario.findOne({ correo });
                if (usuario) {
                    const raw = this.genRawToken();
                    const tokenHash = this.hashToken(raw);
                    usuario.passwordResetTokens = usuario.passwordResetTokens || [];
                    usuario.passwordResetTokens.push({
                        tokenHash,
                        expiresAt: this.nowPlusMinutes(this.RESET_TTL_MIN),
                        meta: { reason: "forgot_password" },
                    });
                    await usuario.save();
                    // En dev, imprimimos el token de reset
                    console.log("PASSWORD_RESET_TOKEN (RAW):", raw);
                }
                // Respuesta genérica para no filtrar existencia de cuentas
                res.status(200).json({
                    message: "Si la cuenta existe, se enviaron instrucciones para restablecer la contraseña (modo dev: token en consola).",
                });
            }
            catch (error) {
                console.error("Error en forgotPassword:", error);
                res.status(500).json({
                    message: "Error al solicitar restablecimiento",
                    error: error instanceof Error ? error.message : error,
                });
            }
        };
        // =================== RESET PASSWORD ===================
        this.resetPassword = async (req, res) => {
            try {
                const { token, nuevaClave } = req.body;
                if (!token || !nuevaClave) {
                    res.status(400).json({ message: "Token y nuevaClave son obligatorios." });
                    return;
                }
                const tokenHash = this.hashToken(token);
                const usuario = await Usuario_1.Usuario.findOne({
                    passwordResetTokens: {
                        $elemMatch: {
                            tokenHash,
                            $or: [{ usedAt: { $exists: false } }, { usedAt: null }],
                            expiresAt: { $gt: new Date() },
                        },
                    },
                }).select("+clave");
                if (!usuario) {
                    res.status(400).json({ message: "Token inválido o expirado." });
                    return;
                }
                // hash de la nueva clave
                const salt = await bcryptjs_1.default.genSalt(this.SALT_ROUNDS);
                const hash = await bcryptjs_1.default.hash(String(nuevaClave), salt);
                usuario.clave = hash;
                // marcar token como usado y (opcional) revocar sesiones
                usuario.passwordResetTokens = (usuario.passwordResetTokens || []).map((t) => t.tokenHash === tokenHash ? { ...t, usedAt: new Date() } : t);
                // Si usas sessions embebidas, puedes revocarlas así:
                if (Array.isArray(usuario.sessions)) {
                    usuario.sessions = usuario.sessions.map((s) => ({ ...s, revokedAt: new Date() }));
                }
                await usuario.save();
                res.status(200).json({ message: "Contraseña restablecida correctamente." });
            }
            catch (error) {
                console.error("Error en resetPassword:", error);
                res.status(500).json({
                    message: "Error al restablecer contraseña",
                    error: error instanceof Error ? error.message : error,
                });
            }
        };
    }
    // ===== helpers =====
    hashToken(raw) {
        return crypto_1.default.createHash("sha256").update(raw).digest("base64url");
    }
    genRawToken(bytes = 32) {
        return crypto_1.default.randomBytes(bytes).toString("base64url");
    }
    nowPlusMinutes(min) {
        return new Date(Date.now() + min * 60 * 1000);
    }
    sanitizeUser(u) {
        if (!u)
            return u;
        const obj = u.toObject ? u.toObject() : u;
        delete obj.clave; // nunca exponer hash
        delete obj.mfaSecretEnc; // por si lo usas después
        delete obj.backupCodes;
        delete obj.emailVerifyTokens;
        delete obj.passwordResetTokens;
        delete obj.mfaTickets;
        delete obj.sessions;
        return obj;
    }
}
exports.AuthController = AuthController;

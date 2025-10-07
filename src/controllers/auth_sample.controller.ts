// auth.controller.ts — clase adaptada con flujos: recuperación (online/offline),
// verificación de OTP (online/offline) y chequeo de sesión.
//
// ⚠️ Requisitos previos en tu esquema Usuario (campos sugeridos):
//  - otp?: string; otp_expires?: Date;
//  - offline_code_hash?: string; offline_code_expires?: Date;
//  - reset_token_hash?: string; reset_expires?: Date;
//  - session_token?: string; session_status?: 'active'|'blocked'|'logged_out'|'expired'|'pending_otp';
//  - session_expires_at?: Date; refresh_token_hash?: string;

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import net from 'net';

import { Usuario } from '../models/Usuario';
import { sendVerificationCode, verifyEmail } from '../services/verification';
import { JWT_SECRET, JWT_ISSUER, JWT_AUDIENCE, ACCESS_TTL, REFRESH_TTL_DAYS, addDays } from '../config/auth';
import { sendEmail } from "../services/send-email";

// === Helpers existentes en tu código ===
function signAccessToken(userId: string, sid: string) {
    const jti = crypto.randomUUID();
    return jwt.sign(
        { sub: userId, sid, jti, iss: JWT_ISSUER, aud: JWT_AUDIENCE },
        JWT_SECRET,
        { expiresIn: ACCESS_TTL }
    );
}

function createOpaqueRefreshToken() {
    return crypto.randomBytes(32).toString('base64url');
}

// === Utilidades internas ===
const OTP_EXP_MIN = 5;            // minutos
const OFFLINE_EXP_MIN = 10;       // minutos (código offline)
const RESET_EXP_MIN = 15;         // minutos (token de reseteo)

const minutesFromNow = (min: number) => new Date(Date.now() + min * 60 * 1000);
const isFuture = (d: unknown) => { const x = new Date(d as any); return Number.isFinite(+x) && x > new Date(); };
const generateNumericCode = (len: number) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');

const quickInternetCheck = (timeoutMs = 800) => new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), timeoutMs + 200);
    const socket = net.connect({ host: '8.8.8.8', port: 53, timeout: timeoutMs });
    socket.on('connect', () => { clearTimeout(timer); socket.end(); resolve(true); });
    socket.on('timeout', () => { clearTimeout(timer); socket.destroy(); resolve(false); });
    socket.on('error', () => { clearTimeout(timer); resolve(false); });
});


class AuthControllerSample {
    private saltRounds = 10;

    // =============================
    //  A) LOGIN con OTP (paso 1)
    // =============================
    // Verifica correo/clave y prepara un OTP.
    // - Si hay internet: guarda otp (texto) + otp_expires y ENVÍA correo.
    // - Si no hay internet: guarda offline_code_hash + offline_code_expires.
    // En ambos casos retorna userId y modo (online/offline). No emite tokens aún.
    public loginStep1 = async (req: Request, res: Response): Promise<void> => {
        try {
            const { correo, clave } = req.body || {};
            if (!correo || !clave) { res.status(400).json({ message: 'Correo y clave son obligatorios.' }); return; }

            const usuario = await Usuario.findOne({ correo }).select('+refresh_token_hash +session_token +session_status');
            if (!usuario) { res.status(401).json({ message: 'Correo o clave incorrectos.' }); return; }
            if (usuario.session_status === 'active') { res.status(401).json({ message: 'Ya hay una sesión activa.' }); return; }
            if (usuario.session_status === 'blocked') { res.status(401).json({ message: 'Cuenta bloqueada.' }); return; }

            const isMatch = await bcrypt.compare(clave, usuario.clave);
            if (!isMatch) { res.status(401).json({ message: 'Correo o clave incorrectos.' }); return; }
            if (!usuario.isVerifed) { res.status(401).json({ message: 'Usuario no verificado' }); return; }

            const hasInternet = await quickInternetCheck();

            if (hasInternet) {
                // OTP online (6 dígitos en claro)
                const otp = generateNumericCode(6);
                const otp_expires = minutesFromNow(OTP_EXP_MIN);
                await Usuario.updateOne({ _id: usuario._id }, { $set: { otp, otp_expires, offline_code_hash: null, offline_code_expires: null, session_status: 'pending_otp' } });


                await sendEmail({
                    to: usuario.correo,
                    subject: 'Tu código de acceso',
                    html: `<p>Tu código de acceso es: <b>${otp}</b> (expira en ${OTP_EXP_MIN} minutos).</p>`,
                })
                // // Enviar correo
                // const sent = await sendEmail(
                //     usuario.correo,
                //     'Tu código de acceso',
                //     `<p>Tu código de acceso es: <b>${otp}</b> (expira en ${OTP_EXP_MIN} minutos).</p>`
                // );
                const sent = true

                res.json({ message: 'OTP enviado', mode: 'online', emailSent: !!sent, userId: String(usuario._id), expiresInMin: OTP_EXP_MIN });
                return;
            } else {
                // OTP offline (4 dígitos con hash)
                const offlineCode = generateNumericCode(4);
                console.log("codigo", offlineCode)
                const hash = await bcrypt.hash(offlineCode, 10);
                const offline_code_expires = minutesFromNow(OFFLINE_EXP_MIN);
                await Usuario.updateOne(
                    { _id: usuario._id },
                    { $set: { offline_code_hash: hash, offline_code_expires, otp: null, otp_expires: null, session_status: 'pending_otp' } }
                );

                res.json({ message: 'Modo offline: usa el código en consola', mode: 'offline', userId: String(usuario._id), expiresInMin: OFFLINE_EXP_MIN, offlineCode: process.env.NODE_ENV === 'development' ? offlineCode : undefined });
                return;
            }
        } catch (error) {
            console.error('loginStep1 error:', error);
            res.status(500).json({ message: 'Error en loginStep1', error: (error as Error).message });
        }
    };

    // =================================
    //  B) Verificación del OTP (paso 2)
    // =================================
    // Acepta { userId, otp }. Valida contra OTP online u offline hash.
    // Si es correcto, emite access token + refresh opaco (cookie) y marca sesión activa.
    public verifyLoginOtp = async (req: Request, res: Response): Promise<void> => {
        try {
            const { userId, otp } = req.body || {};
            if (!userId || !otp) { res.status(400).json({ message: 'Faltan datos' }); return; }

            const user = await Usuario.findById(userId).select('+refresh_token_hash +session_token +session_status +otp +otp_expires +offline_code_hash +offline_code_expires');
            if (!user) { res.status(404).json({ message: 'Usuario no encontrado' }); return; }

            const now = new Date();
            let mode: 'online' | 'offline' = 'online';
            let ok = false;

            if (user.otp && user.otp_expires && new Date(user.otp_expires) > now && String(user.otp) === String(otp)) {
                ok = true; mode = 'online';
            } else if (user.offline_code_hash && user.offline_code_expires && new Date(user.offline_code_expires) > now) {
                ok = await bcrypt.compare(String(otp), String(user.offline_code_hash));
                if (ok) mode = 'offline';
            }

            if (!ok) { res.status(401).json({ message: 'Código inválido o expirado' }); return; }

            // Preparar sesión y tokens
            const sid = crypto.randomUUID();
            const accessToken = signAccessToken(String(user._id), sid);

            const refreshToken = createOpaqueRefreshToken();
            const refreshHash = await bcrypt.hash(refreshToken, 12);

            await Usuario.updateOne(
                { _id: user._id },
                {
                    $set: {
                        session_token: sid,
                        session_status: 'active',
                        session_expires_at: addDays(new Date(), REFRESH_TTL_DAYS),
                        last_login_at: new Date(),
                        refresh_token_hash: refreshHash,
                        // limpiar códigos
                        otp: null, otp_expires: null, offline_code_hash: null, offline_code_expires: null,
                    }
                }
            );

            res.cookie('rt', refreshToken, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: REFRESH_TTL_DAYS * 24 * 3600 * 1000 });

            res.json({ message: mode === 'offline' ? 'Autenticación offline exitosa' : 'Autenticación exitosa', token: accessToken, mode });
        } catch (error) {
            console.error('verifyLoginOtp error:', error);
            res.status(500).json({ message: 'Error al verificar OTP', error: (error as Error).message });
        }
    };

    // =====================================
    //  C) Recuperación de contraseña (Paso 1)
    // =====================================
    // Genera token de reseteo (hash en BD). Si hay internet, envía email; de lo contrario,
    // devuelve token de consola (solo en DEV) para escenarios offline/soporte.
    public forgotPassword = async (req: Request, res: Response): Promise<void> => {
        try {
            const { correo } = req.body || {};
            if (!correo) { res.status(400).json({ message: 'Correo requerido' }); return; }

            const user = await Usuario.findOne({ correo }).select('_id correo');
            if (!user) { res.status(200).json({ message: 'Si el correo existe, enviaremos instrucciones.' }); return; }

            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetHash = await bcrypt.hash(resetToken, 10);
            const resetExpires = minutesFromNow(RESET_EXP_MIN);

            await Usuario.updateOne({ _id: user._id }, { $set: { reset_token_hash: resetHash, reset_expires: resetExpires } });

            const hasInternet = await quickInternetCheck();
            let emailSent = false;
            if (hasInternet) {
                const link = `${process.env.APP_URL || 'http://localhost:5000'}/reset?correo=${encodeURIComponent(correo)}&token=${resetToken}`;
                // emailSent = await sendEmail(correo, 'Restablece tu contraseña', `<p>Enlace válido por ${RESET_EXP_MIN} minutos:</p><p><a href="${link}">Restablecer contraseña</a></p>`);
                await sendEmail({
                    to: correo,
                    subject: 'Restablece tu contraseña',
                    html: `<p>Enlace válido por ${RESET_EXP_MIN} minutos:</p><p><a href="${link}">Restablecer contraseña</a></p>`,
                })

                emailSent = true
            } else {
                console.log("reset token: ", resetToken)
            }

            res.json({ message: 'Solicitud de restablecimiento registrada', mode: hasInternet ? 'online' : 'offline', emailSent, token: process.env.NODE_ENV === 'development' ? resetToken : undefined, validForMinutes: RESET_EXP_MIN });
        } catch (error) {
            console.error('forgotPassword error:', error);
            res.status(500).json({ message: 'Error al solicitar restablecimiento', error: (error as Error).message });
        }
    };

    // =====================================
    //  D) Restablecer contraseña (Paso 2)
    // =====================================
    public resetPassword = async (req: Request, res: Response): Promise<void> => {
        try {
            const { correo, token, nuevaClave } = req.body || {};
            if (!correo || !token || !nuevaClave) { res.status(400).json({ message: 'Faltan datos' }); return; }

            const user = await Usuario.findOne({ correo }).select('_id reset_token_hash reset_expires');
            if (!user || !user.reset_token_hash || !isFuture(user.reset_expires)) { res.status(400).json({ message: 'Token inválido o expirado' }); return; }

            const ok = await bcrypt.compare(String(token), String(user.reset_token_hash));
            if (!ok) { res.status(400).json({ message: 'Token inválido' }); return; }

            const newHash = await bcrypt.hash(String(nuevaClave), this.saltRounds);
            await Usuario.updateOne({ _id: user._id }, { $set: { clave: newHash, reset_token_hash: null, reset_expires: null } });

            res.json({ message: 'Contraseña actualizada' });
        } catch (error) {
            console.error('resetPassword error:', error);
            res.status(500).json({ message: 'Error al restablecer contraseña', error: (error as Error).message });
        }
    };

    // =====================================
    //  E) Chequeo de estado de sesión
    // =====================================
    // Lee el JWT (Authorization: Bearer <token>) y devuelve tiempo restante.
    public checkSession = async (req: Request, res: Response): Promise<void> => {
        try {
            const header = req.get('Authorization') || '';
            const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
            if (!token) { res.status(401).json({ message: 'Token ausente' }); return; }

            const decoded = jwt.verify(token, JWT_SECRET) as any; // contiene exp, sub, sid, etc.
            const nowSec = Math.floor(Date.now() / 1000);
            const expSec = decoded?.exp as number | undefined;
            const secondsLeft = expSec ? Math.max(0, expSec - nowSec) : 0;

            // Opcional: corroborar que la sesión en BD siga activa
            const user = await Usuario.findById(decoded?.sub).select('session_status');
            const sessionOk = user?.session_status === 'active';

            res.json({ active: sessionOk, secondsLeft, minutesLeft: Math.floor(secondsLeft / 60) });
        } catch (error: any) {
            const isExpired = error?.name === 'TokenExpiredError';
            res.status(401).json({ message: isExpired ? 'Sesión expirada' : 'Token inválido' });
        }
    };

    // =============================
    //  Métodos ya existentes (tus originales)
    // =============================
    public login = async (req: Request, res: Response): Promise<void> => {
        // ⚠️ Mantengo tu login original para compatibilidad, pero considera migrar a loginStep1 + verifyLoginOtp
        try {
            const { correo, clave } = req.body;
            if (!correo || !clave) { res.status(400).json({ message: 'Correo y clave son obligatorios.' }); return; }

            const usuario = await Usuario.findOne({ correo });
            if (!usuario) { res.status(401).json({ message: 'Correo o clave incorrectos.' }); return; }
            if (usuario.session_status === 'active') { res.status(401).json({ message: 'Ya hay una sesión activa.' }); return; }
            if (usuario.session_status === 'blocked') { res.status(401).json({ message: 'Cuenta bloqueada.' }); return; }

            const isMatch = await bcrypt.compare(clave, usuario.clave);
            if (!isMatch) { res.status(401).json({ message: 'Correo o clave incorrectos.' }); return; }
            if (!usuario.isVerifed) { res.status(401).json({ message: 'Usuario no verificado' }); return; }

            const sid = crypto.randomUUID();
            const accessToken = signAccessToken(String(usuario._id), sid);
            const refreshToken = createOpaqueRefreshToken();
            const refreshHash = await bcrypt.hash(refreshToken, 12);

            await Usuario.updateOne(
                { _id: usuario._id },
                { $set: { session_token: sid, session_status: 'active', session_expires_at: addDays(new Date(), REFRESH_TTL_DAYS), last_login_at: new Date(), refresh_token_hash: refreshHash } }
            );

            res.cookie('rt', refreshToken, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: REFRESH_TTL_DAYS * 24 * 3600 * 1000 });
            res.json({ message: 'Inicio de sesión exitoso', token: accessToken });
        } catch (error) {
            console.error('Error al iniciar sesión: ', error);
            res.status(500).json({ message: 'Error al iniciar sesión:', error: error instanceof Error ? error.message : error });
        }
    };

    public register = async (req: Request, res: Response): Promise<void> => {
        try {
            const { clave, ...usuarioData } = req.body;
            const { correo } = usuarioData;
            const hashedPassword = await bcrypt.hash(clave, this.saltRounds);
            const newUsuario = new Usuario({ ...usuarioData, clave: hashedPassword });
            const usuarioSaved = await newUsuario.save();
            const usuarioToReturn = usuarioSaved.toObject();
            await sendVerificationCode(correo);
            res.status(201).json(usuarioToReturn);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Error al crear el usuario', error });
        }
    };

    public sendVerificationCode = async (req: Request, res: Response) => {
        try {
            const { correo } = req.body;
            await sendVerificationCode(correo);
            res.status(200).json({ message: `Codigo de verificación enviado al ${correo}` });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: `Error al enviar el codigo de verificación: ${error}` });
        }
    };

    public verifyEmail = async (req: Request, res: Response) => {
        try {
            const { correo, code } = req.body;
            await verifyEmail(correo, code);
            res.status(200).json({ message: 'Correo electrónico verificado exitosamente' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: `Error al verificar la cuenta: ${error}` });
        }
    };

    public logout = async (req: Request, res: Response): Promise<void> => {
        try {
            const userId = req.body.userId;
            if (!userId) { res.status(400).json({ message: 'Falta userId' }); return; }
            await Usuario.updateOne({ _id: userId }, { $set: { session_status: 'logged_out', session_token: '', session_expires_at: null, refresh_token_hash: '' } });
            res.clearCookie('rt');
            res.json({ message: 'Sesión cerrada' });
        } catch {
            res.status(500).json({ message: 'Error al cerrar sesión' });
        }
    };

    public refreshToken = async (req: Request, res: Response): Promise<void> => {
        try {
            const rt = (req.cookies as any)?.rt;
            if (!rt) { res.status(401).json({ message: 'Falta refresh token' }); return; }
            const { uid } = (req.signedCookies as any) || {};
            if (!uid) { res.status(401).json({ message: 'No autenticado' }); return; }

            const user = await Usuario.findById(uid).select('+refresh_token_hash +session_token +session_status +session_expires_at');
            if (!user) { res.status(401).json({ message: 'No autenticado' }); return; }

            if (user.session_status !== 'active') { res.status(401).json({ message: 'Sesión inválida' }); return; }
            if (!user.session_expires_at || user.session_expires_at <= new Date()) {
                await Usuario.updateOne({ _id: user._id }, { $set: { session_status: 'expired' } });
                res.status(401).json({ message: 'Sesión expirada' }); return;
            }

            const ok = await bcrypt.compare(rt, user.refresh_token_hash || '');
            if (!ok) { res.status(401).json({ message: 'Refresh inválido' }); return; }

            const newExpires = addDays(new Date(), REFRESH_TTL_DAYS);
            const newRt = createOpaqueRefreshToken();
            const newHash = await bcrypt.hash(newRt, 12);
            await Usuario.updateOne({ _id: user._id }, { $set: { refresh_token_hash: newHash, session_expires_at: newExpires } });

            const newAccess = signAccessToken(String(user._id), user.session_token);
            res.cookie('rt', newRt, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: REFRESH_TTL_DAYS * 24 * 3600 * 1000 });
            res.json({ token: newAccess });
        } catch {
            res.status(401).json({ message: 'No se pudo refrescar el token' });
        }
    };
}

export { AuthControllerSample };


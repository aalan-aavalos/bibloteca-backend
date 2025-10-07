import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { Usuario } from "../models/Usuario";
import { sendVerificationCode, verifyEmail } from "../services/verification"

import { JWT_SECRET, JWT_ISSUER, JWT_AUDIENCE, ACCESS_TTL, REFRESH_TTL_DAYS, addDays } from "../config/auth";

function signAccessToken(userId: string, sid: string) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    { sub: userId, sid, jti, iss: JWT_ISSUER, aud: JWT_AUDIENCE },
    JWT_SECRET,
    { expiresIn: ACCESS_TTL }
  );
}

// Refresh token opaco (string aleatorio) + hash en BD
function createOpaqueRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

class AuthController {
  private JWT_SECRET = "VbSyQYMJL+8QMKJkq77+5BcHitvrP0Gu2Kp7DsGoe2U=";
  private saltRounds = 10;

  public login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { correo, clave } = req.body;

      if (!correo || !clave) {
        res.status(400).json({ message: "Correo y clave son obligatorios." });
        return;
      }

      const usuario = await Usuario.findOne({ correo });

      if (!usuario) {
        res.status(401).json({ message: "Correo o clave incorrectos." });
        return;
      }

      if (usuario.session_status === "active") {
        res.status(401).json({ message: "No se pudo realizar el inicio de sesión porque ya hay una sesión activa." });
        return;
      }
      if (usuario.session_status === "blocked") {
        res.status(401).json({ message: "No se puede iniciar sesión porque la cuenta esta bloqueada temporalmente o permanentemente." });
        return;
      }

      const isMatch = await bcrypt.compare(clave, usuario.clave);
      if (!isMatch) {
        res.status(401).json({ message: "Correo o clave incorrectos." });
        return;
      }

      if (!usuario.isVerifed) {
        res.status(401).json({ message: "Usuario no verificado" });
        return;
      }

      const sid = crypto.randomUUID();
      const accessToken = signAccessToken(String(usuario._id), sid);

      const refreshToken = createOpaqueRefreshToken();
      const refreshHash = await bcrypt.hash(refreshToken, 12);

      await Usuario.updateOne(
        { _id: usuario._id },
        {
          $set: {
            session_token: sid,
            session_status: "active",
            session_expires_at: addDays(new Date(), REFRESH_TTL_DAYS),
            last_login_at: new Date(),
            refresh_token_hash: refreshHash, // ➕ campo nuevo recomendado
          },
        }
      );

      // cookie httpOnly para refresh
      res.cookie("rt", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        maxAge: REFRESH_TTL_DAYS * 24 * 3600 * 1000,
      });

      res.json({
        message: "Inicio de sesión exitoso",
        token: accessToken,
        // usuario sanitizado (sin clave, sin hash)
      });
    } catch (error) {
      console.error("Error al iniciar sesión: ", error);
      res.status(500).json({
        message: "Error al iniciar sesión:",
        error: error instanceof Error ? error.message : error,
      });
    }
  };


  public register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { clave, ...usuarioData } = req.body;
      const { correo } = usuarioData

      // Encriptar contraseña
      const hashedPassword = await bcrypt.hash(clave, this.saltRounds);

      const newUsuario = new Usuario({
        ...usuarioData,
        clave: hashedPassword,
      });

      const usuarioSaved = await newUsuario.save();

      // No retornar la contraseña
      const usuarioToReturn = usuarioSaved.toObject();

      // Mandar correo de verificación
      await sendVerificationCode(correo);

      res.status(201).json(usuarioToReturn);
    } catch (error) {
      console.error(error)
      res.status(500).json({ message: "Error al crear el usuario", error });
    }
  }

  public sendVerificationCode = async (req: Request, res: Response) => {
    try {
      const { correo } = req.body

      await sendVerificationCode(correo)

      res.status(200).json({ message: `Codigo de verificación enviado al ${correo}` })
    } catch (error) {
      console.error(error)
      res.status(500).json({ message: `Error al enviar el codigo de verificación: ${error}` })
    }
  }

  public verifyEmail = async (req: Request, res: Response) => {
    try {
      const { correo, code } = req.body;
      await verifyEmail(correo, code);

      res.status(200).json({
        message: "Correo electrónico verificado exitosamente",
      });
    } catch (error) {

      console.error(error)
      res.status(500).json({ message: `Error al verificar la cuenta: ${error}` })
    }
  };

  public logout = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.body.userId; // según tu integración
      if (!userId) {
        res.status(400).json({ message: "Falta userId" });
        return
      }

      await Usuario.updateOne(
        { _id: userId },
        { $set: { session_status: "logged_out", session_token: "", session_expires_at: null, refresh_token_hash: "" } }
      );

      res.clearCookie("rt");
      res.json({ message: "Sesión cerrada" });
    } catch {
      res.status(500).json({ message: "Error al cerrar sesión" });
    }
  }

  public refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const rt = req.cookies?.rt;
      if (!rt) res.status(401).json({ message: "Falta refresh token" });

      // Identifica al usuario (1 sesión por usuario)
      // Opción simple: el userId viene por encabezado separado o en cookie firmada (si no, añade un refresh JWT).
      // Aquí asumimos que rt es opaco y que ya tienes el userId en una cookie firmada 'uid', o recibes 'correo' en body.
      const { uid } = req.signedCookies || {};
      if (!uid) {
        res.status(401).json({ message: "No autenticado" })
        return
      };

      const user = await Usuario.findById(uid).select("+refresh_token_hash +session_token +session_status +session_expires_at");
      if (!user) {
        res.status(401).json({ message: "No autenticado" });
        return
      }

      if (user.session_status !== "active") res.status(401).json({ message: "Sesión inválida" });
      if (!user.session_expires_at || user.session_expires_at <= new Date()) {
        await Usuario.updateOne({ _id: user._id }, { $set: { session_status: "expired" } });
        res.status(401).json({ message: "Sesión expirada" });
        return
      }

      const ok = await bcrypt.compare(rt, user.refresh_token_hash || "");
      if (!ok) {
        res.status(401).json({ message: "Refresh inválido" });
        return
      }

      // (opcional) sliding session: extiende expiración
      const newExpires = addDays(new Date(), REFRESH_TTL_DAYS);

      // Rotación del refresh
      const newRt = createOpaqueRefreshToken();
      const newHash = await bcrypt.hash(newRt, 12);

      await Usuario.updateOne(
        { _id: user._id },
        { $set: { refresh_token_hash: newHash, session_expires_at: newExpires } }
      );

      const newAccess = signAccessToken(String(user._id), user.session_token);

      res.cookie("rt", newRt, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        maxAge: REFRESH_TTL_DAYS * 24 * 3600 * 1000,
      });

      res.json({ token: newAccess });
    } catch {
      res.status(401).json({ message: "No se pudo refrescar el token" });
    }
  }

}



export { AuthController };

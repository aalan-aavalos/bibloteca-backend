import { Request, Response, NextFunction } from "express";

import jwt from "jsonwebtoken";


import { Usuario } from "../models/Usuario";


import { JWT_SECRET } from "../config/auth";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
    try {
        const auth = req.headers.authorization || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return res.status(401).json({ message: "No autenticado" });

        const payload = jwt.verify(token, JWT_SECRET) as any;

        const user = await Usuario.findById(payload.sub).select("+session_token +session_status +session_expires_at");
        if (!user) return res.status(401).json({ message: "No autenticado" });

        if (user.session_status !== "active") return res.status(401).json({ message: "Sesión inválida" });
        if (payload.sid !== user.session_token) return res.status(401).json({ message: "Token de sesión inválido" });
        if (!user.session_expires_at || user.session_expires_at <= new Date()) {
            await Usuario.updateOne({ _id: user._id }, { $set: { session_status: "expired" } });
            return res.status(401).json({ message: "Sesión expirada" });
        }

        // opcional: req.user = user;
        return next();
    } catch {
        return res.status(401).json({ message: "Token inválido" });
    }
}

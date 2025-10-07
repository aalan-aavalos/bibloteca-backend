import { Usuario } from "../models/Usuario";

import { sendEmail } from "../services/send-email";
import { verificationEmailTemplate } from "../templates/verificationEmailTemplate"

export async function sendVerificationCode(correo: string) {
    try {
        const user = await Usuario.findOne({ correo });
        if (!user) {
            throw new Error("Usuario no encontrado")
        }

        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = new Date(Date.now() + 10 * 60 * 1000);

        await Usuario.updateOne(
            { correo },
            {
                $set: {
                    "verification_code": code,
                    "verification_expiresAt": expires,
                },
            }
        );

        await sendEmail({
            to: correo,
            subject: "Verifica tu cuenta",
            html: verificationEmailTemplate(user.nombre, code),
        })
    } catch (err) {
        console.error("Error al enviar codigo de verificación", err)
        throw new Error(err)
    }
}

export async function verifyEmail(correo: string, code: string) {
    try {
        const user = await Usuario.findOne({ correo });

        if (!user || user.verification_code !== code) {
            throw new Error("Código de verificación incorrecto");
        }
        if (user.verification_expiresAt && user.verification_expiresAt < new Date()) {
            throw new Error("Código de verificación expirado");
        }


        await Usuario.updateOne(
            { correo },
            {
                $set: {
                    isVerifed: true,
                    verification_code: "",
                    verification_expiresAt: null,
                    verification_verifiedAt: new Date()
                },
            }
        );


    } catch (error) {
        console.error("Error al verificacar codigo", error)
        throw new Error(error)
    }

};
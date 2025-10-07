// app/api/send-email/route.ts
import nodemailer from "nodemailer";

export async function sendEmail(body) {
    const { to, subject, html } = body

    try {
        const transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE,
            auth: {
                user: process.env.EMAIL_USERNAME,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        await transporter.sendMail({
            from: `"Bibloteca" <${process.env.EMAIL_FROM}>`,
            to,
            subject,
            html,
            headers: {
                'X-Priority': '1',
                'X-MSMail-Priority': 'High',
                'Importance': 'high'
            },
        });

        return ({ success: true });
    } catch (error) {
        return ([
            { success: false, error: error },
            { status: 500 }]
        );
    }
}
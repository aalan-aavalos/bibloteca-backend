export function verificationEmailTemplate(name: string, code: string): string {
  return `
    <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
      <div style="max-width: 600px; margin: auto; background-color: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #333;">Hola ${name ?? "usuario"} 👋</h2>
        <p style="font-size: 16px; color: #555;">
          Gracias por registrarte en Bibloteca. Por favor verifica tu correo ingresando el siguiente codigo:
        </p>
        <div style="margin: 20px 0; padding: 15px; background-color: #f0f0f0; border-left: 4px solid #2563eb; font-size: 22px; font-weight: bold; letter-spacing: 2px; color: #333; text-align:center;">
          <code style="font-family: 'Courier New', monospace;">${code}</code>
        </div>
        <p style="font-size: 14px; color: #888;">
          Este código expira en unos minutos. Si tú no te registraste, ignora este correo.
        </p>
        <p style="font-size: 14px; color: #aaa; margin-top: 30px;">
          — El equipo de Bibloteca
        </p>
      </div>
    </div>
  `;
}

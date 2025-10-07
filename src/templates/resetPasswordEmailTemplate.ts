export function resetPasswordEmailTemplate(name: string, url: string): string {
  return `
    <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f9f9f9;">
      <div style="max-width: 600px; margin: auto; background-color: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #333;">Hola ${name ?? "usuario"} 👋</h2>
        <p style="font-size: 16px; color: #555;">
          Recibimos una solicitud para restablecer tu contraseña en Bibloteca.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${url}" style="background-color: #16a34a; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 16px; font-weight: bold;">
            Restablecer contraseña
          </a>
        </div>
        <p style="font-size: 14px; color: #888;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br>
          <a href="${url}" style="color: #2563eb;">${url}</a>
        </p>
        <p style="font-size: 14px; color: #aaa; margin-top: 30px;">
          — El equipo de Bibloteca
        </p>
      </div>
    </div>
  `;
}

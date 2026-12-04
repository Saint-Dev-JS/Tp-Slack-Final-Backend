function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function verificationEmail({ name, link, hours }) {
  const safeName = escapeHtml(name);
  return {
    subject: 'Activá tu cuenta de Slack',
    text: `Hola ${name}! Activá tu cuenta entrando a este link (vence en ${hours} horas): ${link}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e5e5;border-radius:8px">
        <h2 style="color:#4a154b;margin-top:0">Hola ${safeName} 👋</h2>
        <p>Gracias por registrarte en <strong>Slack</strong>. Para activar tu cuenta hacé clic en el botón:</p>
        <p style="text-align:center;margin:32px 0">
          <a href="${link}" style="background:#4a154b;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">Verificar mi email</a>
        </p>
        <p style="font-size:13px;color:#555">Si el botón no funciona, copiá este link en tu navegador:<br><a href="${link}">${link}</a></p>
        <p style="font-size:13px;color:#555">El link vence en ${hours} horas.</p>
      </div>`,
  };
}

module.exports = { verificationEmail };

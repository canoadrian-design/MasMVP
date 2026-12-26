// Google Apps Script: envía por Gmail cada mensaje que le manda tu base de datos.
// Pega este código en script.google.com (proyecto nuevo) y cambia SECRETO por tu frase.
const SECRETO = "PEGA_AQUI_TU_FRASE_SECRETA";

const ADMIN = "canoadrian209@gmail.com";   // aquí te llegan los reportes (nadie más lo ve)

const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRETO) return ContentService.createTextOutput("no");   // solo acepta llamadas con tu frase

  if (d.action === "guardian") {            // correo al acudiente para confirmar el perfil de un menor
    if (!d.to) return ContentService.createTextOutput("sin destinatario");
    MailApp.sendEmail({
      to: d.to, name: "MasMPV",
      subject: "[MasMPV] Confirma el perfil de " + String(d.playerName).slice(0, 60),
      htmlBody:
        "<p>Hola, <b>" + esc(d.playerName) + "</b> es menor de edad y quiere publicar su perfil deportivo en MasMPV. " +
        "Para hacerlo necesita la autorización de su acudiente o representante legal.</p>" +
        "<p>Al pulsar el botón confirmas que eres su representante legal, que autorizas publicar su nombre, país, deporte y referencias, " +
        "y que aceptas los Términos y la Política de privacidad. Puedes pedir que se oculte o elimine en cualquier momento.</p>" +
        "<p><a href='" + esc(d.link) + "' style='background:#ff1a2b;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold'>Confirmar y autorizar</a></p>" +
        "<p style='font-size:12px;color:#666'>Si no esperabas este correo, ignóralo: el perfil no se publicará. El enlace vence en 7 días.</p>"
    });
    return ContentService.createTextOutput("enviado");
  }

  if (d.action === "report") {              // aviso de un perfil reportado
    MailApp.sendEmail({
      to: ADMIN, name: "MasMPV",
      subject: "[MasMPV] Reporte: " + String(d.playerName).slice(0, 60),
      htmlBody: "<p>Perfil reportado: <b>" + esc(d.playerName) + "</b>" + (d.minor ? " (MENOR DE EDAD)" : "") + "</p>" +
        "<p>Motivo: " + esc(d.reason) + "</p><p>Detalles: " + esc(d.details || "—") + "</p>" +
        "<p>Para ocultarlo: Supabase → Table Editor → players → fila con id <code>" + esc(d.playerId) + "</code> → marca <b>hidden</b> → Save.</p>"
    });
    return ContentService.createTextOutput("enviado");
  }

  // Mensaje de un reclutador a un deportista (o a su acudiente)
  if (!d.to) return ContentService.createTextOutput("sin destinatario");
  const hola = d.minor ? "Hola, eres el acudiente de " + esc(d.playerName) + "." : "Hola " + esc(d.playerName) + ",";
  MailApp.sendEmail({
    to: d.to, replyTo: d.senderEmail, name: "MasMPV",
    subject: "[MasMPV] " + String(d.subject).slice(0, 100),
    htmlBody:
      "<p>" + hola + " " + esc(d.senderName || "Alguien") + " (" + esc(d.senderEmail) + ") te escribió en MasMPV:</p>" +
      "<p><b>" + esc(d.subject) + "</b></p>" +
      "<p style='white-space:pre-wrap'>" + esc(d.body) + "</p>" +
      "<hr><p style='font-size:12px;color:#666'>Puedes responder a este correo. No compartas datos personales con desconocidos" +
      (d.minor ? "; los mensajes a menores llegan al acudiente" : "") + ".</p>"
  });
  return ContentService.createTextOutput("enviado");
}

import { Resend } from "resend";

if (!process.env.RESEND_API_KEY) {
  throw new Error("A variável RESEND_API_KEY não foi configurada.");
}

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({ to, subject, html } = {}) {
  if (
    typeof to !== "string" ||
    !to.trim() ||
    typeof subject !== "string" ||
    !subject.trim() ||
    typeof html !== "string" ||
    !html.trim()
  ) {
    throw new Error("Dados inválidos para envio de e-mail.");
  }

  const { data, error } = await resend.emails.send({
    from: "CineTrack <onboarding@resend.dev>",
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Erro ao enviar e-mail:", error);
    throw new Error("Não foi possível enviar o e-mail.");
  }

  return data;
}

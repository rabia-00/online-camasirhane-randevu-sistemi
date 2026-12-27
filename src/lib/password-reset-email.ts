import nodemailer from "nodemailer";

function getSmtpConfiguration() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM?.trim();

  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !user ||
    !password ||
    !from
  ) {
    return null;
  }

  return { host, port, user, password, from };
}

function getApplicationUrl() {
  const value = process.env.APP_URL?.trim();
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:")
    ) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

export function isPasswordResetEmailConfigured() {
  return Boolean(getSmtpConfiguration() && getApplicationUrl());
}

export function createPasswordResetUrl(token: string) {
  const applicationUrl = getApplicationUrl();
  if (!applicationUrl) {
    throw new Error("APP_URL is not configured correctly.");
  }

  const resetUrl = new URL("/reset-password", applicationUrl);
  resetUrl.searchParams.set("token", token);
  return resetUrl.toString();
}

export async function sendPasswordResetEmail(
  recipient: string,
  resetUrl: string,
) {
  const smtp = getSmtpConfiguration();
  if (!smtp) {
    throw new Error("SMTP settings are incomplete.");
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    requireTLS: smtp.port !== 465,
    auth: { user: smtp.user, pass: smtp.password },
  });

  const text = `Şifre sıfırlama isteğiniz alındı. Yeni şifre belirlemek için bu bağlantıyı açın:\n\n${resetUrl}\n\nBağlantı 1 saat geçerlidir. Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`;

  await transporter.sendMail({
    from: smtp.from,
    to: recipient,
    subject: "Şifre sıfırlama isteği",
    text,
    html: `
      <p>Şifre sıfırlama isteğiniz alındı.</p>
      <p><a href="${resetUrl}">Yeni şifre belirleyin</a></p>
      <p>Bağlantı 1 saat geçerlidir.</p>
      <p>Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.</p>
    `.trim(),
  });
}

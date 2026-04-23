type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

type SendMailResult = {
  sent: boolean;
};

function getMailerConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();

  if (!host || !from) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT ?? "587");
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD ?? "";

  return {
    host,
    port,
    secure,
    from,
    auth: user ? { user, pass: password } : undefined
  };
}

async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  const config = getMailerConfig();

  if (!config) {
    console.info(`[mail skipped] ${input.subject} -> ${input.to}\n${input.text}`);
    return { sent: false };
  }

  const { default: nodemailer } = await import("nodemailer");
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth
  });

  await transporter.sendMail({
    from: config.from,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html
  });

  return { sent: true };
}

export async function sendInviteEmail(params: {
  email: string;
  fullName: string;
  inviteUrl: string;
}) {
  return sendMail({
    to: params.email,
    subject: "Приглашение в Medic LK",
    text: `Здравствуйте, ${params.fullName}.\n\nДля активации кабинета перейдите по ссылке:\n${params.inviteUrl}\n\nЕсли вы не ожидали это письмо, просто проигнорируйте его.`,
    html: `<p>Здравствуйте, ${params.fullName}.</p><p>Для активации кабинета перейдите по ссылке:</p><p><a href="${params.inviteUrl}">${params.inviteUrl}</a></p><p>Если вы не ожидали это письмо, просто проигнорируйте его.</p>`
  });
}

export async function sendResetPasswordEmail(params: {
  email: string;
  fullName: string;
  resetUrl: string;
}) {
  return sendMail({
    to: params.email,
    subject: "Сброс пароля в Medic LK",
    text: `Здравствуйте, ${params.fullName}.\n\nЧтобы задать новый пароль, перейдите по ссылке:\n${params.resetUrl}\n\nЕсли вы не запрашивали сброс пароля, просто проигнорируйте это письмо.`,
    html: `<p>Здравствуйте, ${params.fullName}.</p><p>Чтобы задать новый пароль, перейдите по ссылке:</p><p><a href="${params.resetUrl}">${params.resetUrl}</a></p><p>Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.</p>`
  });
}

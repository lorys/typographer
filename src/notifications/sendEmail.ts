import nodemailer, { type Transporter } from "nodemailer";
import { readEnv, requireEnv } from "../config/env.js";

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: requireEnv("SMTP_HOST"),
    port: Number(readEnv("SMTP_PORT") ?? 587),
    secure: readEnv("SMTP_SECURE") === "true",
    auth: readEnv("SMTP_USER") ? { user: requireEnv("SMTP_USER"), pass: requireEnv("SMTP_PASS") } : undefined,
  });
  return transporter;
}

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  await getTransporter().sendMail({ from: requireEnv("SMTP_FROM"), to, subject, text });
}

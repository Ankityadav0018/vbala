import nodemailer from "nodemailer";
import { formatINR } from "@/lib/utils/format";

interface OrderEmailPayload {
  to: string;
  customerName: string;
  orderNumber: string;
  status: string;
  paymentMethod: "razorpay" | "cod";
  totalPaise: number;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

export async function sendVbalaOrderEmail(
  payload: OrderEmailPayload
): Promise<void> {
  if (!isSmtpConfigured() || !payload.to) {
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const from = process.env.SMTP_FROM || "Vbala <orders@vbala.in>";
  const subject = `Vbala Order ${payload.orderNumber} — ${payload.status.toUpperCase()}`;
  const totalFormatted = formatINR(payload.totalPaise);

  const trackingBlock = payload.trackingNumber
    ? `<p><strong>Tracking Number:</strong> ${payload.trackingNumber}${
        payload.trackingUrl
          ? ` (<a href="${payload.trackingUrl}">Track Shipment</a>)`
          : ""
      }</p>`
    : "";

  const html = `
    <div style="font-family: Arial, sans-serif; color: #2F2418; background-color: #F7F2E4; padding: 24px;">
      <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; padding: 28px; border: 1px solid #E8DCC0;">
        <h1 style="color: #1F4D36; margin-top: 0;">Vbala</h1>
        <p>Namaste ${payload.customerName || "Customer"},</p>
        <p>Your Vbala order <strong>${payload.orderNumber}</strong> is currently <strong>${payload.status}</strong>.</p>
        <p><strong>Payment Method:</strong> ${payload.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}<br/>
           <strong>Order Total:</strong> ${totalFormatted}</p>
        ${trackingBlock}
        <hr style="border: none; border-top: 1px solid #E8DCC0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #7A4E2D;">Thank you for supporting rural Indian artisans with Vbala.</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: payload.to,
      subject,
      text: `Namaste ${payload.customerName}, your Vbala order ${payload.orderNumber} is ${payload.status}. Total: ${totalFormatted}.`,
      html,
    });
  } catch (err) {
    console.error("Vbala order email failed:", err);
  }
}

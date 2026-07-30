import nodemailer from 'nodemailer';
import type { Order } from '../src/types';

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

const itemsRows = (order: Order) =>
  order.items
    .map(
      (it) => `
    <tr>
      <td style="padding:8px 0;font-size:12px;color:#44403c;">${it.quantity}x ${it.title}${it.selectedVariantName ? ` (${it.selectedVariantName})` : ''} <span style="color:#a8a29e;font-family:monospace;">${it.sku}</span></td>
      <td style="padding:8px 0;font-size:12px;color:#2D2421;text-align:right;white-space:nowrap;">Rs. ${(it.price * it.quantity).toLocaleString()}</td>
    </tr>`
    )
    .join('');

function emailShell(bodyHtml: string) {
  return `
  <div style="background:#FAF4F0;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#FFFDF9;border:1px solid #E8DCD5;border-radius:16px;overflow:hidden;">
      <div style="background:#2D2421;color:#fff;padding:20px 24px;font-size:18px;font-weight:bold;letter-spacing:0.05em;">
        VELVET &amp; VOW COSMETICS
      </div>
      <div style="padding:24px;">${bodyHtml}</div>
    </div>
  </div>`;
}

export function renderCustomerEmail(order: Order) {
  return emailShell(`
    <p style="font-weight:bold;color:#2D2421;font-size:14px;">Dear ${order.customerName},</p>
    <p style="color:#57534e;font-size:13px;line-height:1.6;">
      Thank you for your order! Your purchase has been confirmed and stock has been reserved in our inventory system.
    </p>
    <div style="background:#FAF4F0;border:1px solid #E4D1C5;border-radius:12px;padding:14px;margin:16px 0;">
      <p style="margin:0;font-weight:bold;color:#1F1917;font-size:13px;">Order Number: <span style="font-family:monospace;color:#A86454;">${order.orderNumber}</span></p>
      <p style="margin:4px 0 0;font-size:11px;color:#78716c;">Payment: ${order.paymentMethod.toUpperCase()} | Status: ${order.orderStatus}</p>
    </div>
    <table style="width:100%;border-collapse:collapse;">
      <tbody>${itemsRows(order)}</tbody>
    </table>
    <div style="border-top:1px solid #E8DCD5;margin-top:12px;padding-top:10px;text-align:right;font-weight:bold;color:#1F1917;font-size:14px;">
      Total: Rs. ${order.totalAmount.toLocaleString()}
    </div>
    <p style="color:#78716c;font-size:11px;font-style:italic;margin-top:16px;">
      Track your order anytime by entering ${order.orderNumber} on our website's order tracking page.
    </p>
    <p style="color:#78716c;font-size:11px;margin-top:8px;">
      Delivering to: ${order.shippingAddress}, ${order.city}
    </p>
  `);
}

export function renderStoreEmail(order: Order) {
  return emailShell(`
    <p style="font-weight:bold;color:#2D2421;font-size:14px;">New order for fulfillment — ${order.orderNumber}</p>
    <table style="width:100%;border-collapse:collapse;font-size:12px;color:#44403c;margin:12px 0;">
      <tbody>
        <tr><td style="padding:3px 0;font-weight:bold;width:120px;">Customer</td><td>${order.customerName}</td></tr>
        <tr><td style="padding:3px 0;font-weight:bold;">Phone</td><td>${order.customerPhone}</td></tr>
        <tr><td style="padding:3px 0;font-weight:bold;">Email</td><td>${order.customerEmail}</td></tr>
        <tr><td style="padding:3px 0;font-weight:bold;">Address</td><td>${order.shippingAddress}, ${order.city} ${order.postalCode}</td></tr>
        <tr><td style="padding:3px 0;font-weight:bold;">Payment</td><td>${order.paymentMethod.toUpperCase()} (${order.paymentStatus})</td></tr>
      </tbody>
    </table>
    <table style="width:100%;border-collapse:collapse;">
      <tbody>${itemsRows(order)}</tbody>
    </table>
    <div style="border-top:1px solid #E8DCD5;margin-top:12px;padding-top:10px;font-size:12px;color:#44403c;">
      <div style="display:flex;justify-content:space-between;">Subtotal <span>Rs. ${order.subtotal.toLocaleString()}</span></div>
      <div style="display:flex;justify-content:space-between;">Shipping <span>Rs. ${order.shippingFee.toLocaleString()}</span></div>
      <div style="display:flex;justify-content:space-between;font-weight:bold;color:#1F1917;font-size:14px;margin-top:4px;">Total <span>Rs. ${order.totalAmount.toLocaleString()}</span></div>
    </div>
    ${order.notes ? `<p style="font-size:12px;color:#78716c;margin-top:12px;">Notes: ${order.notes}</p>` : ''}
  `);
}

// ponytail: single global transporter reused across requests, no per-request pooling/retry — add if send volume grows.
export async function sendOrderEmails(order: Order): Promise<{ sent: boolean; sentAt?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing) — skipping real email send, using simulated preview.');
    return { sent: false };
  }

  const from = process.env.MAIL_FROM || 'Velvet & Vow <orders@velvetandvow.com>';
  const storeEmail = process.env.STORE_ORDER_EMAIL || 'orders@velvetandvow.com';

  await Promise.all([
    transporter.sendMail({
      from,
      to: order.customerEmail,
      subject: `Order Confirmation #${order.orderNumber} - Velvet & Vow Cosmetics`,
      html: renderCustomerEmail(order),
    }),
    transporter.sendMail({
      from,
      to: storeEmail,
      subject: `New Order for Fulfillment #${order.orderNumber}`,
      html: renderStoreEmail(order),
    }),
  ]);

  return { sent: true, sentAt: new Date().toISOString() };
}

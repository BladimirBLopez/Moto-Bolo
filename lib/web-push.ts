import "server-only";

import webPush from "web-push";

let configuredWith = "";

export function obtenerWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || "";
  const subject = process.env.VAPID_SUBJECT?.trim() || "";
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Falta configurar la clave VAPID de notificaciones push.");
  }

  const config = `${publicKey}\n${privateKey}\n${subject}`;
  if (configuredWith !== config) {
    webPush.setVapidDetails(subject, publicKey, privateKey);
    configuredWith = config;
  }
  return webPush;
}

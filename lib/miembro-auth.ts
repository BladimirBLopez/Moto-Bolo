import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createHmac, timingSafeEqual } from "node:crypto";

function sign(payload: string) {
  const key = process.env.MEMBER_SESSION_SECRET?.trim();
  if (!key || key.length < 32) throw new Error("Falta configurar MEMBER_SESSION_SECRET");
  return createHmac("sha256", key).update(payload).digest();
}

export function crearSesion(id: string) {
  const payload = Buffer.from(JSON.stringify({ usuario: id, expires: Date.now() + 604800000 })).toString("base64url");
  return payload + "." + sign(payload).toString("base64url");
}

function verificarSesion(token: string) {
  const [payload, signature, ...extra] = token.split(".");
  if (!payload || !signature || extra.length) return null;
  const supplied = Buffer.from(signature, "base64url");
  const expected = sign(payload);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  const session = JSON.parse(Buffer.from(payload, "base64url").toString());
  return session.expires > Date.now() ? session : null;
}

export async function obtenerMiembroActual() {
  const cookieStore =
    await cookies();

  const token =
    cookieStore.get(
      "miembro_token"
    )?.value;

  if (!token) {
    return null;
  }

  const sesion =
    await verificarSesion(token);

  if (
    !sesion ||
    typeof sesion.usuario !== "string"
  ) {
    return null;
  }

  const miembro =
    await prisma.miembro.findUnique({
      where: {
        id: sesion.usuario,
      },

      select: {
        id: true,
        nombres: true,
        apellidos: true,
        codigoReferido: true,
        estado: true,
        activado: true,
      },
    });

  if (
    !miembro ||
    miembro.estado !== "ACTIVO" ||
    !miembro.activado
  ) {
    return null;
  }

  return miembro;
}

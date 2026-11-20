import { adminClient, sendToSubscriptions, type PushRow } from "@/lib/push-server";

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return new Response("No autorizado", { status: 401 });
  const admin = adminClient();
  const { data: user, error } = await admin.auth.getUser(token);
  if (error || !user.user) return new Response("No autorizado", { status: 401 });

  const { data: subs } = await admin.from("push_subscriptions").select("*").eq("user_id", user.user.id);
  if (!subs?.length) return new Response("No hay dispositivos suscritos", { status: 400 });

  const sent = await sendToSubscriptions(admin, subs as PushRow[], {
    title: "🔔 Notificación de prueba",
    body: "¡Funciona! Así te llegarán tus recordatorios.",
    url: "/",
    tag: "test",
  });
  return Response.json({ sent });
}

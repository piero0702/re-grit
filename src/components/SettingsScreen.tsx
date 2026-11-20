"use client";

import { Bell, LogOut, Palmtree, Share, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAddVacation, useAppData, useDeleteVacation, useUpdateProfile } from "@/lib/data";
import { todayKey } from "@/lib/domain/dates";
import { currentSubscription, disablePush, enablePush, isIOS, isStandalone, pushSupported, sendTestPush } from "@/lib/push-client";
import { supabase } from "@/lib/supabase";
import { Button, Card, Field, Header, Spinner, Toggle, inputCls } from "./ui";

export function SettingsScreen() {
  const { data, isLoading } = useAppData();
  const update = useUpdateProfile();
  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!data) return null;
  const p = data.profile;
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [deviceTz];

  return (
    <div className="space-y-4 pb-8">
      <Header title="Ajustes" />

      <InstallHint />
      <Notifications />

      {p && (
        <Card className="space-y-3">
          <Toggle label="Mostrar rachas" checked={p.streaks_enabled} onChange={(v) => update.mutate({ id: p.id, streaks_enabled: v })} />
          <Field label="Zona horaria (para recordatorios)">
            <select value={p.timezone} onChange={(e) => update.mutate({ id: p.id, timezone: e.target.value })} className={inputCls}>
              {!zones.includes(p.timezone) && <option value={p.timezone}>{p.timezone}</option>}
              {zones.map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
          </Field>
          {p.timezone !== deviceTz && (
            <button className="text-sm text-accent" onClick={() => update.mutate({ id: p.id, timezone: deviceTz })}>
              Usar la de este dispositivo ({deviceTz})
            </button>
          )}
        </Card>
      )}

      <Vacations />

      <Button variant="soft" className="w-full" onClick={() => supabase().auth.signOut()}>
        <LogOut className="mr-1 inline size-4" /> Cerrar sesión
      </Button>
    </div>
  );
}

function InstallHint() {
  // screens only render client-side (behind AuthGate), so reading navigator here is safe
  const [show] = useState(() => isIOS() && !isStandalone());
  if (!show) return null;
  return (
    <Card className="border-accent/40 bg-accent/10 text-sm">
      <p className="mb-1 font-semibold">Instala la app en tu iPhone</p>
      <p className="text-muted">
        En Safari toca <Share className="inline size-4" /> <b>Compartir</b> → <b>Agregar a pantalla de inicio</b>. Las notificaciones solo funcionan desde la app instalada.
      </p>
    </Card>
  );
}

function Notifications() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on">(() => (pushSupported() ? "loading" : "unsupported"));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pushSupported()) return;
    currentSubscription().then((s) => setState(s && Notification.permission === "granted" ? "on" : "off"));
  }, []);

  async function run(fn: () => Promise<void>, ok: string, next?: typeof state) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg(ok);
      if (next) setState(next);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2 font-semibold">
        <Bell className="size-5 text-accent" /> Notificaciones
      </div>
      {state === "loading" && <Spinner />}
      {state === "unsupported" && (
        <p className="text-sm text-muted">Este navegador no soporta notificaciones push. En iPhone, instala la app en la pantalla de inicio (iOS 16.4 o superior).</p>
      )}
      {state === "off" && (
        <Button className="w-full" disabled={busy} onClick={() => run(enablePush, "¡Notificaciones activadas!", "on")}>
          Activar notificaciones
        </Button>
      )}
      {state === "on" && (
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" disabled={busy} onClick={() => run(sendTestPush, "Notificación de prueba enviada")}>
            Probar
          </Button>
          <Button variant="danger" className="flex-1" disabled={busy} onClick={() => run(disablePush, "Notificaciones desactivadas", "off")}>
            Desactivar
          </Button>
        </div>
      )}
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </Card>
  );
}

function Vacations() {
  const { data } = useAppData();
  const add = useAddVacation();
  const del = useDeleteVacation();
  const [from, setFrom] = useState(todayKey());
  const [to, setTo] = useState(todayKey());
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2 font-semibold">
        <Palmtree className="size-5 text-success" /> Modo vacaciones
      </div>
      <p className="text-xs text-muted">Durante estos días no se rompen las rachas ni cuentan para los promedios.</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Desde">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Hasta">
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputCls} />
        </Field>
      </div>
      <Button variant="soft" className="w-full" disabled={to < from || add.isPending} onClick={() => add.mutate({ start_date: from, end_date: to })}>
        Agregar periodo
      </Button>
      {data?.vacations.map((v) => (
        <div key={v.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
          <span>🌴 {v.start_date} → {v.end_date}</span>
          <button onClick={() => del.mutate(v.id)} className="p-1 text-danger" aria-label="Eliminar periodo"><Trash2 className="size-4" /></button>
        </div>
      ))}
    </Card>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Building2, Clock, Store, Receipt, Save, CalendarClock } from "lucide-react";
import { useAdmin } from "@/services/adminStore";
import type { BusinessSettings } from "@/types";
import { Field, PageHead, Toggle, useToast } from "@/components/admin/ui";

export default function AjustesPage() {
  const { state, dispatch, ready } = useAdmin();
  const toast = useToast();
  const [s, setS] = useState<BusinessSettings>(state.settings);
  useEffect(() => {
    if (ready) setS(state.settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const set = <K extends keyof BusinessSettings>(k: K, v: BusinessSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(state.settings);
  const save = () => {
    dispatch({ type: "saveSettings", settings: s });
    toast("Ajustes guardados");
  };

  return (
    <>
      <PageHead
        eyebrow="Configuración"
        title="Ajustes"
        sub="Datos que salen en la web y en las facturas."
        actions={
          <button className="btn" disabled={!dirty} onClick={save}>
            <Save /> Guardar cambios
          </button>
        }
      />
      <div className="a-grid a-two">
        <section className="a-card">
          <div className="a-card-h">
            <h2>
              <Building2 /> Datos del negocio
            </h2>
          </div>
          <div className="a-form">
            <div className="a-fgrid">
              <Field label="Nombre comercial">
                <input value={s.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label="Titular">
                <input value={s.owner} onChange={(e) => set("owner", e.target.value)} />
              </Field>
              <Field label="Nombre fiscal" hint="El que sale en las facturas.">
                <input value={s.legalName} onChange={(e) => set("legalName", e.target.value)} />
              </Field>
              <Field label="NIF">
                <input value={s.nif} onChange={(e) => set("nif", e.target.value.toUpperCase())} />
              </Field>
              <Field label="Dirección" full>
                <input value={s.address} onChange={(e) => set("address", e.target.value)} />
              </Field>
              <Field label="Barrio">
                <input value={s.neighbourhood} onChange={(e) => set("neighbourhood", e.target.value)} />
              </Field>
              <Field label="Código postal">
                <input value={s.postalCode} onChange={(e) => set("postalCode", e.target.value)} inputMode="numeric" />
              </Field>
              <Field label="Teléfono">
                <input value={s.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" />
              </Field>
              <Field label="Email">
                <input value={s.email} onChange={(e) => set("email", e.target.value)} type="email" />
              </Field>
              <Field label="Instagram" full>
                <input value={s.instagram} onChange={(e) => set("instagram", e.target.value.replace("@", ""))} />
              </Field>
            </div>
          </div>
        </section>

        <div className="a-grid" style={{ alignContent: "start" }}>
          <section className="a-card">
            <div className="a-card-h">
              <h2>
                <Clock /> Horario
              </h2>
              <Toggle checked={s.hoursConfirmed} onChange={(v) => set("hoursConfirmed", v)} label={<span className="a-small">{s.hoursConfirmed ? "Confirmado" : "Sin confirmar"}</span>} />
            </div>
            {!s.hoursConfirmed && <div className="a-note" style={{ marginBottom: 10 }}>Mientras no lo confirmes, la web dirá «Horario pendiente de confirmar».</div>}
            {s.hours.map((h, i) => (
              <div className="a-hours-row" key={h.day}>
                <b>{h.day}</b>
                <Toggle
                  checked={h.open}
                  onChange={(v) => set("hours", s.hours.map((x, j) => (j === i ? { ...x, open: v } : x)))}
                />
                <input
                  className="a-input"
                  value={h.open ? h.hours : "Cerrado"}
                  disabled={!h.open}
                  aria-label={`Horario del ${h.day}`}
                  placeholder="8:00–14:00 / 17:00–20:00"
                  onChange={(e) => set("hours", s.hours.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)))}
                  style={{ opacity: h.open ? 1 : 0.5 }}
                />
              </div>
            ))}
          </section>

          <section className="a-card">
            <div className="a-card-h">
              <h2>
                <CalendarClock /> Encargos
              </h2>
            </div>
            <div className="a-form">
              <Field label="Antelación mínima" hint="La web no deja elegir días antes de este plazo.">
                <select value={s.leadTimeHours} onChange={(e) => set("leadTimeHours", Number(e.target.value))}>
                  {[24, 48, 72, 96].map((h) => (
                    <option key={h} value={h}>
                      {h} horas ({h / 24} día{h > 24 ? "s" : ""})
                    </option>
                  ))}
                </select>
              </Field>
              <div className="a-section-t">
                <Store size={13} style={{ verticalAlign: -2 }} /> Métodos de recogida
              </div>
              <div className="a-row">
                <div className="a-row-main">
                  <div className="a-row-t">Recogida en tienda</div>
                  <div className="a-row-s">{s.address}</div>
                </div>
                <Toggle checked={s.pickupMethods.tienda} onChange={(v) => set("pickupMethods", { ...s.pickupMethods, tienda: v })} />
              </div>
              <div className="a-row">
                <div className="a-row-main">
                  <div className="a-row-t">Envío a domicilio</div>
                  <div className="a-row-s">Aún no disponible en la web.</div>
                </div>
                <Toggle checked={s.pickupMethods.domicilio} onChange={(v) => set("pickupMethods", { ...s.pickupMethods, domicilio: v })} />
              </div>
            </div>
          </section>

          <section className="a-card">
            <div className="a-card-h">
              <h2>
                <Receipt /> Facturas
              </h2>
            </div>
            <div className="a-fgrid">
              <Field label="Serie completas" hint={`Ej.: ${s.invoiceSeries.completa}${new Date().getFullYear()}-0001`}>
                <input value={s.invoiceSeries.completa} onChange={(e) => set("invoiceSeries", { ...s.invoiceSeries, completa: e.target.value.toUpperCase() })} />
              </Field>
              <Field label="Serie simplificadas" hint={`Ej.: ${s.invoiceSeries.simplificada}${new Date().getFullYear()}-0001`}>
                <input value={s.invoiceSeries.simplificada} onChange={(e) => set("invoiceSeries", { ...s.invoiceSeries, simplificada: e.target.value.toUpperCase() })} />
              </Field>
            </div>
          </section>
        </div>
      </div>
      {dirty && (
        <div style={{ position: "sticky", bottom: 96, display: "flex", justifyContent: "center", marginTop: 16, zIndex: 5 }}>
          <button className="btn" onClick={save} style={{ boxShadow: "0 20px 40px -12px rgba(255,106,26,.6)" }}>
            <Save /> Guardar cambios
          </button>
        </div>
      )}
    </>
  );
}

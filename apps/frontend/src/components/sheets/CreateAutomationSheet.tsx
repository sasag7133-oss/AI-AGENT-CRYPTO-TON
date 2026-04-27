"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { Icon, type IconName } from "@/components/Icons";
import { useStore, type Automation } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const TYPES: { id: Automation["type"]; icon: IconName; title: string; desc: string }[] = [
  { id: "dca",    icon: "repeat",  title: "DCA",     desc: "Покупай регулярно" },
  { id: "sniper", icon: "bolt",    title: "Sniper",  desc: "Новые перспективные пулы" },
  { id: "alert",  icon: "bell",    title: "Alert",   desc: "Уведомление по цене" },
  { id: "copy",   icon: "copy",    title: "Copy",    desc: "Повтор за трейдером" },
];

const TOKENS = ["TON", "USDT", "NOT", "stTON", "DOGS"];

export function CreateAutomationSheet({ open }: { open: boolean }) {
  const { dispatch } = useStore();
  const [step, setStep] = useState<"type" | "params">("type");
  const [type, setType] = useState<Automation["type"]>("dca");
  const [token, setToken] = useState("TON");
  const [amount, setAmount] = useState("20");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [direction, setDirection] = useState<"below" | "above">("below");
  const [price, setPrice] = useState("0.045");

  const close = () => {
    dispatch({ type: "close-sheet" });
    setTimeout(() => {
      setStep("type");
      setType("dca");
      setAmount("20");
      setToken("TON");
    }, 420);
  };

  const handleNext = () => {
    haptic("light");
    setStep("params");
  };

  const handleCreate = () => {
    let title = "";
    let desc = "";
    let icon: IconName = "repeat";

    switch (type) {
      case "dca":
        title = `DCA · Покупка ${token}`;
        desc = `$${amount} / ${frequency === "daily" ? "день" : "неделю"} · ${frequency === "daily" ? 30 : 12} периодов`;
        icon = "repeat";
        break;
      case "sniper":
        title = `Sniper · новые пулы ${token}`;
        desc = `min liq $50k · max tax 5% · max $${amount}/trade`;
        icon = "bolt";
        break;
      case "alert":
        title = `Alert · ${token} ${direction === "below" ? "<" : ">"} $${price}`;
        desc = `push в чат · сейчас отслеживается`;
        icon = "bell";
        break;
      case "copy":
        title = `Copy · трейдер`;
        desc = `max $${amount}/trade · stop loss 8%`;
        icon = "copy";
        break;
      case "limit":
        title = `Limit · ${token}`;
        desc = `куплю ${amount} ${token} по $${price}`;
        icon = "target";
        break;
    }

    haptic("success");
    dispatch({
      type: "create-automation",
      automation: { type, icon, title, desc, enabled: true, pnl: { kind: "neutral", text: "только запущена" } },
    });
    dispatch({
      type: "show-toast",
      toast: { title: "Автоматизация создана", detail: title },
    });
    close();
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={step === "type" ? "Создать автоматизацию" : `Новая ${TYPES.find((t) => t.id === type)?.title}`}
      footer={
        step === "type" ? (
          <button className="btn-primary" onClick={handleNext}>
            Далее
          </button>
        ) : (
          <>
            <button className="btn-secondary" onClick={() => setStep("type")}>← Назад</button>
            <button className="btn-primary" onClick={handleCreate}>
              Создать
            </button>
          </>
        )
      }
    >
      {step === "type" && (
        <>
          <div className="field-help" style={{ marginBottom: 14 }}>
            Выбери что должен делать агент в фоне. Все автоматизации работают в твоих лимитах из настроек.
          </div>
          <div className="type-grid">
            {TYPES.map((t) => (
              <button
                key={t.id}
                className={`type-card ${type === t.id ? "on" : ""}`}
                onClick={() => { haptic("selection"); setType(t.id); }}
              >
                <span className="type-card-ic"><Icon name={t.icon} size={14} /></span>
                <b>{t.title}</b>
                <span>{t.desc}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === "params" && type === "dca" && (
        <>
          <div className="field">
            <label className="field-label">Какой токен покупать</label>
            <div className="segmented">
              {TOKENS.slice(0, 4).map((t) => (
                <button
                  key={t}
                  className={`segmented-btn ${token === t ? "on" : ""}`}
                  onClick={() => { haptic("selection"); setToken(t); }}
                >{t}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">Сумма за покупку</label>
            <div className="field-input">
              <span className="prefix">$</span>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
              <span className="suffix">USDT</span>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Частота</label>
            <div className="segmented">
              <button
                className={`segmented-btn ${frequency === "daily" ? "on" : ""}`}
                onClick={() => { haptic("selection"); setFrequency("daily"); }}
              >Каждый день</button>
              <button
                className={`segmented-btn ${frequency === "weekly" ? "on" : ""}`}
                onClick={() => { haptic("selection"); setFrequency("weekly"); }}
              >Еженедельно</button>
            </div>
            <div className="field-help">
              Бюджет: {frequency === "daily" ? `$${parseFloat(amount) * 30} за 30 дней` : `$${parseFloat(amount) * 12} за 12 недель`}
            </div>
          </div>
        </>
      )}

      {step === "params" && type === "alert" && (
        <>
          <div className="field">
            <label className="field-label">Токен</label>
            <div className="segmented">
              {TOKENS.slice(0, 4).map((t) => (
                <button
                  key={t}
                  className={`segmented-btn ${token === t ? "on" : ""}`}
                  onClick={() => { haptic("selection"); setToken(t); }}
                >{t}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="field-label">Условие</label>
            <div className="segmented">
              <button
                className={`segmented-btn ${direction === "below" ? "on" : ""}`}
                onClick={() => { haptic("selection"); setDirection("below"); }}
              ><Icon name="arrow-down" size={11} /> Ниже</button>
              <button
                className={`segmented-btn ${direction === "above" ? "on" : ""}`}
                onClick={() => { haptic("selection"); setDirection("above"); }}
              ><Icon name="arrow-up" size={11} /> Выше</button>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Цена</label>
            <div className="field-input">
              <span className="prefix">$</span>
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" step="0.0001" />
            </div>
            <div className="field-help">Push прилетит в чат когда цена пересечёт лимит.</div>
          </div>
        </>
      )}

      {step === "params" && (type === "sniper" || type === "copy") && (
        <>
          <div className="field">
            <label className="field-label">Макс. сумма за trade</label>
            <div className="field-input">
              <span className="prefix">$</span>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
              <span className="suffix">USDT</span>
            </div>
            <div className="field-help">
              {type === "sniper"
                ? "Агент будет заходить только в проверенные пулы (verified, top10 < 25%)."
                : "Агент будет повторять сделки выбранного трейдера в этих лимитах."}
            </div>
          </div>
        </>
      )}
    </BottomSheet>
  );
}

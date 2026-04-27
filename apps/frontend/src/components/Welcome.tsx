"use client";

import { useEffect, useState } from "react";
import { Orb } from "./Orb";
import { Icon } from "./Icons";
import { haptic } from "@/lib/telegram";

const KEY = "zenith-onboarded-v1";

export function Welcome() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(KEY)) {
      setShow(true);
    }
  }, []);

  const dismiss = () => {
    haptic("light");
    localStorage.setItem(KEY, "1");
    setShow(false);
  };

  return (
    <div className={`welcome ${show ? "show" : ""}`} aria-hidden={!show}>
      <div className="welcome-orb">
        <Orb withStatus={false} />
      </div>
      <h1>Добро пожаловать<br />в Zenith</h1>
      <p>AI-агент для крипто-операций в TON.<br />Работает в фоне, но всегда спрашивает перед опасным.</p>

      <div className="welcome-features">
        <div className="welcome-feat">
          <span className="welcome-feat-ic"><Icon name="chat" size={14} /></span>
          <div>
            <b>Один интент</b>
            <span>«купи TON на $50» — агент сам выберет DEX и проверит риск</span>
          </div>
        </div>
        <div className="welcome-feat">
          <span className="welcome-feat-ic"><Icon name="sliders" size={14} /></span>
          <div>
            <b>Автоматизации</b>
            <span>DCA, Sniper, Copy, Alert — всё в твоих лимитах</span>
          </div>
        </div>
        <div className="welcome-feat">
          <span className="welcome-feat-ic"><Icon name="shield" size={14} /></span>
          <div>
            <b>Безопасность first</b>
            <span>Приватный ключ остаётся в кошельке. Агент только готовит транзакции.</span>
          </div>
        </div>
      </div>

      <button className="onb-cta" onClick={dismiss}>
        Начать
      </button>
    </div>
  );
}

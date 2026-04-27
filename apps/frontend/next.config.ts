import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Разрешить запросы через browser-preview прокси и localtunnel (для Telegram Mini App тестов на телефоне)
  allowedDevOrigins: ["127.0.0.1", "localhost", "*.loca.lt", "*.trycloudflare.com", "*.ngrok-free.app", "*.ngrok.io"],
};

export default nextConfig;

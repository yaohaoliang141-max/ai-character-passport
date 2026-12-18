import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "分镜制作台 · Character Passport",
  description: "AI 短剧分镜、人物道具资产与连续性工作台",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" className="h-full antialiased"><body>{children}</body></html>;
}

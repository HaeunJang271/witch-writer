import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Gowun_Batang } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE, SiteHeader } from "@/components/SiteHeader";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const gowun = Gowun_Batang({
  variable: "--font-gowun",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.intro,
  appleWebApp: { capable: true, title: SITE.short, statusBarStyle: "default" },
  // icons를 적으면 app/icon.svg 자동 연결이 꺼지므로 함께 적는다.
  icons: { icon: { url: "/icon.svg", type: "image/svg+xml" }, apple: "/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE.name,
    title: SITE.name,
    description: SITE.intro,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 노치와 홈바 자리까지 쓴다. 그만큼의 여백은 globals.css에서 준다.
  viewportFit: "cover",
  themeColor: "#FAF9F6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${cormorant.variable} ${gowun.variable} antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

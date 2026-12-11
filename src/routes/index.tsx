import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { Footer, Header } from "@/components/site/Chrome";
import { Hero } from "@/components/site/Hero";
import { Credentials } from "@/components/site/Credentials";
import { Lap } from "@/components/site/Lap";
import { Paddock } from "@/components/site/Paddock";
import { Reel } from "@/components/site/Reel";
import { ScrollRail } from "@/components/site/ScrollRail";
import { Soundtrack } from "@/components/site/Soundtrack";
import { Contact, Partner, Reach, Season, Why } from "@/components/site/Sections";
import { startScroll } from "@/lib/scroll";

const TITLE = "محمد غروي — ملف المتسابق وعرض رعاية موسم 2027";
const DESCRIPTION =
  "متسابق سعودي على منصة التتويج في كأس السيارات الأمريكية بحلبة البحرين الدولية. المسيرة، السيارة، الوصول الإعلامي وعرض رعاية موسم 2027.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => startScroll(), []);

  useEffect(() => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    window.localStorage.removeItem("lang");
  }, []);

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Reel />
        <Lap />
        <Credentials />
        <Paddock />
        <Reach />
        <Why />
        <Season />
        <Partner />
        <Contact />
      </main>
      <Footer />
      <Soundtrack />
      <ScrollRail />
    </>
  );
}

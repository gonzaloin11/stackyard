import type { Metadata } from "next";
import { AiSection } from "@/components/home/AiSection";
import { CallToAction } from "@/components/home/CallToAction";
import { Features } from "@/components/home/Features";
import { Hero } from "@/components/home/Hero";
import { HomeFooter } from "@/components/home/HomeFooter";
import { HomeNav } from "@/components/home/HomeNav";
import { Pricing } from "@/components/home/Pricing";

export const metadata: Metadata = {
  title: "Stackyard",
  description: "One searchable place for your snippets, prompts, commands, notes, files, images and links.",
};

// The marketing homepage. Design reference: prototypes/homepage/.
export default function Home() {
  return (
    // data-home turns on smooth scrolling for the in-page links (globals.css)
    <div data-home className="relative isolate overflow-x-clip">
      {/* Faint dot grid behind the page, strongest near the top */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-size-[24px_24px] mask-[linear-gradient(to_bottom,#000,transparent_70%)]"
      />
      <a
        href="#main"
        className="absolute -top-12 left-4 z-100 rounded-lg bg-foreground px-3.5 py-2 text-background focus:top-4"
      >
        Skip to content
      </a>
      <HomeNav />
      <main id="main">
        <Hero />
        <Features />
        <AiSection />
        <Pricing />
        <CallToAction />
      </main>
      <HomeFooter />
    </div>
  );
}

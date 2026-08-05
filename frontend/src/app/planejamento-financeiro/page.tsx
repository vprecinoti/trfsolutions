import type { Metadata } from "next";
import { Inter } from "next/font/google";
import LandingPage from "./LandingPage";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Planejamento Financeiro 360º | TRF Finance",
  description:
    "Organize, proteja e expanda seu patrimônio com planejamento financeiro independente e acompanhamento contínuo.",
};

export default function PlanejamentoFinanceiroPage() {
  return (
    <main className={inter.className}>
      <LandingPage />
    </main>
  );
}

"use client";

import ScaleBox from "./ScaleBox";
import TwinCard, { CARD_SIZE, type CardData } from "./TwinCard";
import { useHost } from "./useHost";

const DEMO: CardData = {
  mode: "twin",
  score: 87,
  me: { name: "You", country: "IN", city: "Mumbai" },
  other: { name: "lena", country: "BR", city: "São Paulo" },
  distanceKm: 13742,
  shared: ["MrBeast", "Ancient Greek philosophy", "Mark Rober", "Car restoration", "Lofi Girl"],
  items: [{ name: "MrBeast", badge: "top-fan" }],
  topFan: { name: "MrBeast", fans: 214 },
  title: "Year of Hobbies & Exploration",
};

export default function SampleCard() {
  const host = useHost();
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[40px] bg-accent/20 blur-3xl" />
      <div className="rotate-[2.5deg] overflow-hidden rounded-[22px] shadow-2xl shadow-black/60 ring-1 ring-white/10 transition-transform duration-500 hover:rotate-0">
        <ScaleBox w={CARD_SIZE.post.w} h={CARD_SIZE.post.h}>
          <TwinCard data={DEMO} format="post" host={host} />
        </ScaleBox>
      </div>
      <p className="mt-4 text-center text-[13px] text-muted">Example card</p>
    </div>
  );
}

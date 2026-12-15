import type React from "react";

interface StatCard {
  label: string;
  value: number;
  icon: React.ReactNode;
  sub: string;
  accent: string;
  iconBg: string;
}

function StatCard({ card }: { card: StatCard }) {
  return (
    <div
      className="bg-white rounded-xl border border-stone-200 p-5 overflow-hidden relative cursor-default card-lift"
      style={{ borderLeft: `3px solid ${card.accent}` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: card.iconBg }}>
          {card.icon}
        </div>
      </div>
      <p
        className="text-3xl font-semibold mb-1 tabular-nums"
        style={{ letterSpacing: "-0.04em", color: card.accent }}
      >
        {card.value}
      </p>
      <p className="text-[13px] font-medium" style={{ color: "#414042" }}>{card.label}</p>
      <p className="text-[11px] text-stone-400 mt-0.5">{card.sub}</p>
    </div>
  );
}

export default function StatCards({ cards }: { cards: StatCard[] }) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8"
    >
      {cards.map((card) => (
        <StatCard key={card.label} card={card} />
      ))}
    </div>
  );
}

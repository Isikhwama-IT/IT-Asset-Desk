"use client";

import dynamic from "next/dynamic";
import type DashboardCharts from "@/components/DashboardCharts";

const DeferredCharts = dynamic(() => import("@/components/DashboardCharts"), {
  ssr: false,
  loading: () => <div className="mb-8" style={{ height: 200 }} />,
});

export default function DashboardChartsWrapper(props: Parameters<typeof DashboardCharts>[0]) {
  return <DeferredCharts {...props} />;
}

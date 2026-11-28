import type { ReactNode } from "react";
import PrismScene from "@/components/PrismScene";

export default function LargePrismScene({ sceneSwitch }: { sceneSwitch?: ReactNode }) {
  return <PrismScene variant="large" sceneSwitch={sceneSwitch} />;
}

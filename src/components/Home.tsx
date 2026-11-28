import HomeHero from "@/components/HomeHero";
import HomeLanding from "@/components/HomeLanding";
import MotionEnhancer from "@/components/motion-enhancer";

export default function Home() {
  return (
    <>
      <MotionEnhancer />
      <main>
        <HomeHero />
        <HomeLanding />
      </main>
    </>
  );
}
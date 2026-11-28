import Model from "@/components/Model";

export default function HomeHero() {
  return (
    <section className="home-stage" id="top" data-home-stage aria-label="Mr. Bill introduction">
      <div className="logo-scroll" data-logo-scroll>
        <h1 className="sr-only">Mr. Bill</h1>
        <div className="hero-model-wrap" data-hero-enter>
          <Model />
        </div>
      </div>
      <a className="scroll-cue" href="#explore">
        {/* <span>SCROLL TO EXPLORE</span>
        <span className="scroll-cue-line" aria-hidden="true" /> */}
      </a>
    </section>
  );
}

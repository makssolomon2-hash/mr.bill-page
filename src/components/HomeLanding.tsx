import Image from "next/image";
import Link from "next/link";
import CreatureField from "@/components/CreatureField";
import MembershipPricing from "@/components/MembershipPricing";

const benefits = [
  { title: "Learn Ableton Live", description: "Follow along with premium courses and build your production skills.", icon: "theartof.png", href: "/courses" },
  { title: "Project files", description: "Open up your favorite tracks and explore how they were made.", icon: "discography.png", href: "/music-project-files" },
  { title: "Production footage", description: "Go inside the studio with screencasts, production videos, and live streams.", icon: "livestream.png", href: "/live-streams" },
  { title: "Sample packs", description: "Find sounds to use in your own productions.", icon: "samples.png", href: "/samples-racks-presets" },
  { title: "HCA Feed", description: "Explore exclusive tips, tricks, and shorter video tutorials.", icon: "perks.png", href: "/hca-feed" },
  { title: "Podcast early access", description: "Listen before the public release, plus enjoy exclusive bonus episodes.", icon: "podcast.png", href: "/podcast" },
];

export default function HomeLanding() {
  return (
    <section className="landing" id="explore" data-landing aria-labelledby="landing-title">
          <CreatureField />
      <div className="landing-intro">
        <div className="landing-intro-heading">
          <p className="landing-kicker" data-reveal><span /> FOR HARDCORE ABLETONEERS</p>
          <h2 id="landing-title" data-reveal>Go deeper.<br /><em>Make more.</em></h2>
        </div>
        <div className="landing-intro-bottom" data-reveal>
          <span>01 / WHAT&apos;S INCLUDED</span>
          <div>
            <p>Courses, project files, sounds, and a community of music makers. Explore what comes with a Hardcore Abletoneer membership.</p>
            <a className="landing-primary" href="#membership">Explore membership <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div>

      <div className="landing-explore">
        <div className="landing-explore-intro">
          <p className="landing-kicker"><span /> THE GOOD STUFF</p>
          <h2>What do you get?</h2>
          <p>Everything included, at no extra cost. Members can access resources without buying each one separately, with direct downloads where available.</p>
        </div>
        <div className="landing-grid">
          {benefits.map((item, index) => (
            <Link className="landing-card" href={item.href} key={item.href} data-reveal>
              <div className="landing-card-top">
                <Image src={`/assets/media/media/images/${item.icon}`} alt="" width={48} height={48} />
                <span aria-hidden="true">↗</span>
              </div>
              <div>
                <span className="landing-card-number">0{index + 1} / INCLUDED</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <MembershipPricing />

      <section className="community" aria-labelledby="community-title">
        <div>
          <p className="landing-kicker"><span /> FIND YOUR PEOPLE</p>
          <h2 id="community-title">Better together.</h2>
          <p>Keep up with the community, share your work, and connect with other producers.</p>
        </div>
        <div className="community-links">
          <a href="https://discord.mrbillstunes.com/">Join the Discord <span aria-hidden="true">↗</span></a>
          <a href="https://www.facebook.com/groups/642411275915673/">Facebook group <span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <footer className="landing-footer">
        <span>MR. BILL / HARDCORE ABLETONEERS</span>
        <a href="#top">BACK TO TOP ↑</a>
      </footer>
    </section>
  );
}

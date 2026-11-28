const planBenefits = [
  "150+ advanced Ableton video tutorials",
  "17 royalty-free sample packs",
  "1,000+ hours of exclusive live streams",
  "Exclusive HCA Feed",
  "Early and bonus podcast episodes",
  "Instant access to new content",
];

const signupUrl = "https://mrbillstunes.com/product/learn-ableton-live-become-a-hardcore-abletoneer-subscription/";

export default function MembershipPricing() {
  return (
    <section className="membership" id="membership" aria-labelledby="membership-title">
      <div className="landing-section-heading">
        <div>
          <p className="landing-kicker"><span /> MEMBERSHIP</p>
          <h2 id="membership-title">Become a Hardcore Abletoneer.</h2>
        </div>
        <p>Join a community of dedicated music producers.</p>
      </div>
      <div className="plans">
        <article className="plan">
          <p className="plan-label">MONTHLY</p>
          <h3>Choose your price.</h3>
          <p className="plan-description">Name your monthly price, starting at</p>
          <p className="plan-price"><span>$20</span> / month</p>
          <ul>{planBenefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
          <a className="plan-link" href={signupUrl}>Explore membership <span aria-hidden="true">↗</span></a>
          <p className="plan-note">Continue to Mr. Bill&apos;s site to sign up.</p>
        </article>
        <article className="plan plan-featured">
          <p className="plan-label">YEARLY <span>SAVE $90</span></p>
          <h3>Go all in.</h3>
          <p className="plan-description">A year for the price of 7.5 months at the monthly minimum.</p>
          <p className="plan-price"><span>$150</span> / year</p>
          <ul>{planBenefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
          <a className="plan-link" href={signupUrl}>Explore membership <span aria-hidden="true">↗</span></a>
          <p className="plan-note">Continue to Mr. Bill&apos;s site to sign up.</p>
        </article>
      </div>
      <p className="pricing-note">Prices and benefits shown as provided; check the membership page for current details.</p>
    </section>
  );
}

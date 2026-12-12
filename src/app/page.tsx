import Link from "next/link";

const steps = [
	{
		number: "01",
		title: "Agree on the details",
		description:
			"Write down the item, price, delivery plan, and deadline before anyone commits.",
	},
	{
		number: "02",
		title: "Keep a shared record",
		description:
			"Both people can follow payment references, delivery updates, and changes in one place.",
	},
	{
		number: "03",
		title: "Resolve issues clearly",
		description:
			"If something goes wrong, preserve the timeline and give both sides a path to raise it.",
	},
];

const timeline = [
	{ label: "Terms shared", time: "Deal created", complete: true },
	{ label: "Payment reference", time: "Waiting for buyer", complete: false },
	{
		label: "Delivery confirmation",
		time: "Waiting for seller",
		complete: false,
	},
];

export default function Home() {
	return (
		<main>
			<header className="site-header">
				<Link className="brand" href="/" aria-label="TrustTrade home">
					<span className="brand-mark" aria-hidden="true">
						T
					</span>
					<span>TrustTrade</span>
				</Link>
				<nav className="main-nav" aria-label="Main navigation">
					<a href="#how-it-works">How it works</a>
					<a href="#sample-deal">Sample deal</a>
				</nav>
				<a className="header-link" href="#get-started">
					Get started <span aria-hidden="true">↗</span>
				</a>
			</header>

			<section className="hero page-wrap" id="get-started">
				<div className="hero-copy">
					<div className="eyebrow">
						<span className="eyebrow-dot" />
						Made for everyday trade
					</div>
					<h1>
						Make the deal clear.
						<br />
						<span className="hero-highlight">Move forward with trust.</span>
					</h1>
					<p className="hero-description">
						A shared place for buyers and sellers to agree on the details, keep
						track of each step, and know what happens next.
					</p>
					<div className="hero-actions">
						<a className="button button-primary" href="#sample-deal">
							See how a deal works <span aria-hidden="true">→</span>
						</a>
						<a className="text-link" href="#how-it-works">
							Explore the steps
						</a>
					</div>
					<p className="hero-footnote">
						Start on TrustTrade or bring a deal from Telegram, Facebook, or a
						conversation in person.
					</p>
				</div>

				<div className="preview-wrap" id="sample-deal">
					<div className="preview-label">
						<span className="preview-pulse" />
						SAMPLE DEAL · DESIGN PREVIEW
					</div>
					<article className="deal-card" aria-label="Sample deal preview">
						<div className="deal-card-top">
							<div>
								<p className="card-kicker">DEAL TT-1048</p>
								<h2>Handmade coffee table</h2>
							</div>
							<span className="status-pill">
								<span className="status-dot" />
								Awaiting payment
							</span>
						</div>

						<div className="deal-amount">
							<span>Agreed amount</span>
							<strong>ETB 8,500</strong>
						</div>

						<div className="people-row">
							<div className="person">
								<span className="avatar avatar-buyer">M</span>
								<span>
									<small>BUYER</small>
									<b>Mekdes</b>
								</span>
							</div>
							<span className="people-arrow" aria-hidden="true">
								↔
							</span>
							<div className="person person-right">
								<span>
									<small>SELLER</small>
									<b>Abel</b>
								</span>
								<span className="avatar avatar-seller">A</span>
							</div>
						</div>

						<section className="timeline" aria-label="Sample deal progress">
							{timeline.map((item) => (
								<div className="timeline-row" key={item.label}>
									<span
										className={`timeline-check${item.complete ? " is-complete" : ""}`}
										aria-hidden="true"
									>
										{item.complete ? "✓" : ""}
									</span>
									<span className="timeline-label">{item.label}</span>
									<span className="timeline-time">{item.time}</span>
								</div>
							))}
						</section>

						<div className="card-note">
							<span className="note-icon" aria-hidden="true">
								✳
							</span>
							<p>A clear timeline helps everyone know where the deal stands.</p>
						</div>
					</article>
					<p className="sample-caption">
						Example only. No real people, payments, or transactions are shown.
					</p>
				</div>
			</section>

			<section className="trust-strip" aria-label="TrustTrade principles">
				<div className="page-wrap trust-strip-inner">
					<span>Built around a shared agreement</span>
					<span>Progress both sides can see</span>
					<span>Clear records when plans change</span>
				</div>
			</section>

			<section className="steps-section page-wrap" id="how-it-works">
				<div className="section-heading">
					<div>
						<p className="section-kicker">A calmer way to trade</p>
						<h2>Good deals start with clear expectations.</h2>
					</div>
					<p>
						TrustTrade gives both people the same record, from the first agreed
						terms through delivery or a dispute.
					</p>
				</div>
				<div className="steps-grid">
					{steps.map((step) => (
						<article className="step-card" key={step.number}>
							<span className="step-number">{step.number}</span>
							<h3>{step.title}</h3>
							<p>{step.description}</p>
						</article>
					))}
				</div>
			</section>

			<section className="boundary-banner page-wrap">
				<span className="boundary-icon" aria-hidden="true">
					i
				</span>
				<p>
					<strong>For this project, payments are simulated.</strong> TrustTrade
					records deal events but does not hold or transfer real money.
				</p>
			</section>

			<footer className="site-footer page-wrap">
				<Link className="brand footer-brand" href="/">
					<span className="brand-mark" aria-hidden="true">
						T
					</span>
					<span>TrustTrade</span>
				</Link>
				<p>Clear terms. Shared progress. Better-informed trade.</p>
				<span className="footer-location">Built in Ethiopia</span>
			</footer>
		</main>
	);
}

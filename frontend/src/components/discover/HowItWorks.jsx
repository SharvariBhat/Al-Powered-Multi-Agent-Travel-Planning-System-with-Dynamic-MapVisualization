const steps = [
  {
    number: "01",
    title: "Choose Places",
    icon: "map",
    description:
      "Select destinations or let our AI suggest hidden gems tailored to your vibe.",
    iconBg: "bg-[#cbd8f0]",
  },
  {
    number: "02",
    title: "Build Route",
    icon: "route",
    description:
      "Optimize your journey for scenic drives, minimal travel time, or specific stops.",
    iconBg: "bg-[#ffc2bd]",
  },
  {
    number: "03",
    title: "Pick Stay",
    icon: "hotel",
    description:
      "Curated accommodations that match your style, from boutique homestays to luxury resorts.",
    iconBg: "bg-[#ffddb0]",
  },
  {
    number: "04",
    title: "Discover",
    icon: "location_on",
    description:
      "Uncover highly-rated local eateries, experiences, and off-the-beaten-path trails.",
    iconBg: "bg-[#e8ebee]",
  },
  {
    number: "05",
    title: "Auto-Itinerary",
    icon: "view_timeline",
    description:
      "Watch as a perfectly paced, day-by-day plan assembles itself instantly.",
    iconBg: "bg-[#e8ebee]",
  },
  {
    number: "06",
    title: "Budgets",
    icon: "account_balance_wallet",
    description:
      "Real-time cost projections across all categories to keep you fully informed.",
    iconBg: "bg-[#e8ebee]",
  },
];

export default function HowItWorks() {
  return (
    <section className="w-full bg-[#f4f5f7] px-6 py-20 md:px-12 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-[1220px]">

        <div className="grid grid-cols-1 gap-14 lg:grid-cols-[0.9fr_2.1fr] lg:gap-x-12">

          {/* LEFT */}
          <div className="lg:pr-8">
            <h2 className="text-[clamp(2.4rem,4vw,3.7rem)] font-bold leading-[0.98] tracking-[-0.055em] text-[#152238]">
              The Art of
              <br />
              Smart Travel.
            </h2>

            <p className="mt-7 max-w-[28rem] text-[15px] leading-[1.65] text-[#4d5968]">
              A seamless flow from inspiration to execution.
              Our intelligence engine handles the logistics,
              so you can focus on the experience.
            </p>
          </div>

          {/* RIGHT */}
          <div className="grid grid-cols-1 gap-x-12 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">

            {steps.map((step) => (
              <div
                key={step.number}
                className="flex flex-col items-start"
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full ${step.iconBg}`}
                >
                  <span className="material-symbols-outlined text-[24px] text-[#1f2a37]">
                    {step.icon}
                  </span>
                </div>

                <h3 className="mt-4 text-[19px] font-bold leading-[1.15] tracking-[-0.025em] text-[#172337]">
                  {step.number}. {step.title}
                </h3>

                <p className="mt-4 max-w-[18rem] text-[15px] leading-[1.55] text-[#5b6573]">
                  {step.description}
                </p>
              </div>
            ))}

          </div>
        </div>

      </div>
    </section>
  );
}
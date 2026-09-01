export default function IntelligenceSection({ onOpenAgents }) {
  return (
    <section className="w-full bg-[#f7f8fa] px-6 py-16 md:px-10 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-[1200px]">

        {/* ================= HEADER ================= */}
        <div className="mb-8 flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
          <div>
            <h2 className="text-[2.2rem] font-bold leading-[0.95] tracking-[-0.05em] text-[#182230] md:text-[2.6rem]">
              Intelligence Inside.
            </h2>

            <p className="mt-3 max-w-[32rem] text-[0.9rem] leading-5 text-[#596575]">
              Seven specialized AI agents work in tandem to craft your perfect
              itinerary. Think of them as your personal travel concierge team.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAgents}
            className="
              rounded-full
              border border-[#d5d9df]
              bg-[#f8f9fa]
              px-5 py-2
              text-[0.75rem]
              font-semibold
              text-[#182230]
              transition
              hover:bg-white
              hover:shadow-sm
            "
          >
            Meet the Agents
          </button>
        </div>

        {/* ================= MAIN GRID ================= */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          {/* ================= ROUTE INTELLIGENCE ================= */}
          <div
            className="
              relative
              overflow-hidden
              rounded-[18px]
              bg-[#e7e9ec]
              p-6
              md:col-span-2
              md:min-h-[270px]
            "
          >
            <div className="relative z-10 max-w-[62%]">
              <div className="mb-3 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#596575]">
                CORE ENGINE
              </div>

              <h3 className="text-[1.45rem] font-semibold leading-[1.08] tracking-[-0.04em] text-[#172231] md:text-[1.55rem]">
                Route Intelligence &
                <br />
                Itinerary Generation
              </h3>

              <p className="mt-4 max-w-[22rem] text-[0.78rem] leading-[1.55] text-[#596575]">
                Complex multi-stop routing solved in milliseconds. Our system
                calculates drive times, optimal departure windows, and
                sequentially builds day-plans that actually make sense in the
                real world.
              </p>
            </div>

            {/* ================= ROUTE DIAGRAM ================= */}
            <div className="absolute bottom-7 right-5 h-[130px] w-[150px] md:right-7">
              {/* diagonal lines */}
              <div className="absolute left-[48px] top-[32px] h-[1px] w-[82px] rotate-[45deg] bg-[#b4bbc3]" />
              <div className="absolute left-[48px] top-[32px] h-[1px] w-[82px] -rotate-[45deg] bg-[#b4bbc3]" />

              <div className="absolute left-[48px] top-[92px] h-[1px] w-[82px] -rotate-[45deg] bg-[#b4bbc3]" />
              <div className="absolute left-[48px] top-[92px] h-[1px] w-[82px] rotate-[45deg] bg-[#b4bbc3]" />

              {/* horizontal line */}
              <div className="absolute left-[30px] top-[62px] h-[1px] w-[100px] bg-[#b4bbc3]" />

              {/* vertical line */}
              <div className="absolute left-[78px] top-[28px] h-[70px] w-[1px] bg-[#b4bbc3]" />

              {/* top node */}
              <div className="absolute left-[70px] top-[20px] h-[18px] w-[18px] rounded-full bg-[#b5bcc4]" />

              {/* left node */}
              <div className="absolute left-[8px] top-[53px] h-[14px] w-[14px] rounded-full bg-[#b5bcc4]" />

              {/* right node */}
              <div className="absolute right-[8px] top-[53px] h-[20px] w-[20px] rounded-full bg-[#aeb6bf]" />

              {/* bottom node */}
              <div className="absolute left-[70px] bottom-[4px] h-[14px] w-[14px] rounded-full bg-[#b5bcc4]" />
            </div>
          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="grid grid-cols-1 gap-4">

            {/* STAY RECOMMENDATIONS */}
            <div
              className="
                min-h-[128px]
                rounded-[18px]
                bg-[#ffbd62]
                p-5
              "
            >
              <div className="mb-5">
                <span className="material-symbols-outlined text-[19px] text-[#171c22]">
                  hotel_class
                </span>
              </div>

              <h3 className="text-[1rem] font-semibold leading-tight tracking-[-0.02em] text-[#171c22]">
                Stay Recommendations
              </h3>

              <p className="mt-2 max-w-[15rem] text-[0.7rem] leading-[1.45] text-[#664d2d]">
                AI-matched accommodations prioritizing location logic and
                aesthetic preference.
              </p>
            </div>

            {/* LOCAL DISCOVERY */}
            <div
              className="
                min-h-[128px]
                rounded-[18px]
                bg-[#b52f35]
                p-5
                text-white
              "
            >
              <div className="mb-5">
                <span className="material-symbols-outlined text-[19px] text-white">
                  explore
                </span>
              </div>

              <h3 className="text-[1rem] font-semibold leading-tight">
                Local Discovery
              </h3>

              <p className="mt-2 max-w-[15rem] text-[0.7rem] leading-[1.45] text-[#f5d9d9]">
                Going beyond the top 10 lists to find authentic cultural
                experiences.
              </p>
            </div>
          </div>

          {/* ================= BUDGET ================= */}
          <div
            className="
              min-h-[120px]
              rounded-[18px]
              bg-[#eceef0]
              p-5
              md:col-span-1
            "
          >
            <div className="mb-8 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#596575]">
              FINANCIAL ENGINE
            </div>

            <h3 className="text-[1rem] font-semibold leading-tight text-[#172231]">
              Budget Calculation
            </h3>

            <p className="mt-2 text-[0.7rem] leading-5 text-[#596575]">
              Dynamic cost tracking.
            </p>
          </div>

          {/* ================= CONTEXTUAL ASSISTANCE ================= */}
          <div
            className="
              relative
              min-h-[120px]
              rounded-[18px]
              bg-[#d2dff8]
              p-5
              md:col-span-2
            "
          >
            <div className="mb-8 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#596575]">
              THE CONCIERGE
            </div>

            <h3 className="max-w-[18rem] text-[1.2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-[#172231]">
              Contextual Assistance
              <br />
              &amp; Curation
            </h3>

            {/* Chat icon */}
            <div className="absolute bottom-5 right-5">
              <span className="material-symbols-outlined text-[27px] text-[#9eabc0]">
                forum
              </span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
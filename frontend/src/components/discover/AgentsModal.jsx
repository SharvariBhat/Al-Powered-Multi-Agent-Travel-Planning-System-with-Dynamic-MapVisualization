const AGENTS = [
  {
    name: 'Route Planner Agent',
    title: 'Multi-Stop Route Optimization',
    detail: 'Calculates the most efficient visiting order using real road networks and driving times.',
  },
  {
    name: 'Stay Recommender Agent',
    title: 'Contextual Accommodations',
    detail: 'Selects hotels & stays strategically positioned along your route to minimize travel fatigue.',
  },
  {
    name: 'POI Explorer Agent',
    title: 'Attractions & Hidden Gems',
    detail: 'Discovers top spots, cultural landmarks, and category-led attractions near your stay.',
  },
  {
    name: 'Itinerary Builder Agent',
    title: 'Day-by-Day Schedule',
    detail: 'Synthesizes selected attractions, stays, and timing into a cohesive, realistic daily plan.',
  },
  {
    name: 'Transit & Travel Agent',
    title: 'Inter-City Transportation',
    detail: 'Finds optimal flights, trains, and bus connections between your origin and destination.',
  },
  {
    name: 'Rental Agent',
    title: 'Local Vehicle Hire',
    detail: 'Recommends self-drive cars, scooters, and bike rentals with daily pricing for local transit.',
  },
  {
    name: 'Budget Agent',
    title: 'Complete Cost Breakdown',
    detail: 'Aggregates stay, travel, rental, and activity costs to generate a realistic expense breakdown.',
  },
];

export default function AgentsModal({ open, onClose, onLaunchPlanner }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-[28px] border border-white/10 bg-surface-container text-primary shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant/30 px-6 py-4 md:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-secondary">Tripcraft AI</p>
            <h2 className="mt-2 text-2xl font-bold md:text-3xl">Meet your trip agents</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-lg text-on-surface-variant transition hover:bg-surface-container"
            aria-label="Close agents modal"
          >
            ×
          </button>
        </div>

        <div className="max-h-[calc(90vh-170px)] overflow-y-auto">
          <div className="grid gap-4 p-6 md:grid-cols-2 md:p-8">
            {AGENTS.map((agent) => (
              <div
                key={agent.name}
                className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-5"
              >
                <div className="mb-3 inline-flex rounded-full bg-secondary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-secondary">
                  {agent.title}
                </div>
                <h3 className="text-xl font-semibold text-primary">{agent.name}</h3>
                <p className="mt-3 text-sm leading-6 text-on-surface-variant">{agent.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 border-t border-outline-variant/30 p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <p className="text-sm text-on-surface-variant">
              These agents work together to turn your preferences into a seamless itinerary.
            </p>

            <button
              type="button"
              onClick={onLaunchPlanner}
              className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary/90"
            >
              Launch planner
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
import mapImage from '../../assets/ChatGPT Image Aug 31, 2026, 11_41_22 PM.png';

export default function TripMapSection({ onDestinationClick }) {
  return (
    <section className="w-full bg-surface-container-lowest py-32 px-6 md:px-12">
      <div className="max-w-container-max mx-auto flex flex-col items-center gap-24 lg:flex-row">
        
        {/* Text Content */}
        <div className="order-2 flex flex-col gap-8 lg:order-1 lg:w-1/2">
          <h2 className="font-headline-xl text-primary">
            Your Entire Trip,
            <br />
            Mapped Out.
          </h2>

          <p className="font-body-lg text-on-surface-variant">
            Forget switching between dozen tabs. TripCraft uses a map-first
            interface. See exactly where your hotel is relative to your planned
            activities, optimized routes, and travel hubs.
          </p>

          <ul className="flex flex-col gap-6">
            <li className="flex items-center gap-4">
              <div className="h-2 w-2 rounded-full bg-secondary" />
              <span className="font-bold uppercase tracking-widest text-primary">
                Spatial Awareness
              </span>
            </li>

            <li className="flex items-center gap-4">
              <div className="h-2 w-2 rounded-full bg-tertiary" />
              <span className="font-bold uppercase tracking-widest text-primary">
                Interactive Plotting
              </span>
            </li>

            <li className="flex items-center gap-4">
              <div className="h-2 w-2 rounded-full bg-primary-fixed-dim" />
              <span className="font-bold uppercase tracking-widest text-primary">
                Real-time Routing
              </span>
            </li>
          </ul>
        </div>

        {/* Map Image */}
        <div
          onClick={onDestinationClick}
          className="group relative h-[500px] w-full cursor-pointer overflow-hidden rounded-[32px] shadow-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_25px_55px_rgba(0,0,0,0.18)] lg:w-1/2"
        >
          <div
            className="h-full w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
            style={{
              backgroundImage: `url(${mapImage})`,
            }}
          />

          {/* Map labels */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Map labels can be added here */}
          </div>
        </div>

      </div>
    </section>
  );
}
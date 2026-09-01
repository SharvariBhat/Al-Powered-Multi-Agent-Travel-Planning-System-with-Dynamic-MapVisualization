import heroImage from '../../assets/a_breathtaking_high_resolution_panoramic_view_of_the_jal_mahal_water_palace_in.png';

export default function HeroSection({
  searchQuery,
  setSearchQuery,
  loading,
  onSearch,
}) {
  return (
    <section
      className="-mt-20 relative w-full h-[870px] min-h-[700px]
        flex flex-col items-center justify-center
        pt-32 pb-24 px-6 md:px-12
        bg-cover bg-center"
      style={{
        backgroundImage: `url(${heroImage})`,
      }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/30 to-transparent" />

      {/* Hero content */}
      <div className="relative z-10 max-w-4xl w-full flex flex-col items-center text-center mt-auto mb-16">
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-on-primary drop-shadow-xl tracking-tighter">
          Plan Less.
          <br />
          <span className="text-tertiary-fixed">
            Travel More.
          </span>
        </h1>

        <p className="font-body-lg text-body-lg text-on-primary/90 max-w-2xl mt-8">
          TripCraft uses AI to build smarter road trips across India—
          from places to stay and things to do, all the way to your
          itinerary and budget.
        </p>

        <div className="flex flex-col sm:flex-row gap-6 mt-12">
          <button
            onClick={() => (window.location.href = '/plan')}
            className="bg-secondary-container text-on-secondary-container px-8 py-4 rounded-full shadow-lg"
          >
            Plan My Trip
          </button>

          <button
            onClick={() => (window.location.href = '/explore')}
            className="bg-white/10 backdrop-blur-md text-white px-8 py-4 rounded-full"
          >
            Explore India
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-full max-w-3xl px-4 z-20">
        <form
          onSubmit={onSearch}
          className="bg-surface rounded-full shadow-xl p-2 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center">
            <span className="material-symbols-outlined text-primary">
              search
            </span>
          </div>

          <div className="flex-1">
            <span className="block text-xs uppercase tracking-widest font-bold text-on-surface-variant">
              Destination
            </span>

            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-primary"
              placeholder="Where do you want to go? e.g. Goa, Coorg, Manali"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-on-primary px-8 py-4 rounded-full font-bold"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>
    </section>
  );
}
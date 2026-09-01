export default function FinalCTA({ onStartPlanning }) {
  return (
    <section className="w-full flex flex-col items-center justify-center py-24 px-6 text-center">

      <h2 className="font-display-lg text-primary mb-8 tracking-tighter">
        Your next trip
        <br />
        starts here.
      </h2>

      <button
        onClick={onStartPlanning}
        className="bg-secondary text-on-secondary px-10 py-5 rounded-full shadow-lg hover:scale-105 transition-transform"
      >
        Start Planning for Free
      </button>

    </section>
  );
}
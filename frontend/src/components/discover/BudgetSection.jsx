export default function BudgetSection() {
  const items = [
    ['bed', 'Boutique Stay', '₹ 18,000', '45%'],
    ['restaurant', 'Dining & Drinks', '₹ 12,000', '30%'],
    ['local_taxi', 'Local Transport', '₹ 6,500', '15%'],
    ['sailing', 'Experiences', '₹ 6,000', '10%'],
  ];

  return (
    <section className="w-full bg-primary text-on-primary py-32 px-6 md:px-12 my-16">

      <div className="max-w-container-max mx-auto flex flex-col md:flex-row gap-24 items-center">

        <div className="md:w-1/2">

          <span className="text-secondary-fixed-dim uppercase tracking-widest font-bold">
            Radical Transparency
          </span>

          <h2 className="font-headline-xl mt-6">
            No Surprises.
            <br />
            Know the Cost.
          </h2>

          <p className="text-on-primary/70 mt-8 text-lg">
            Our Budget agent calculates real-time estimates based
            on regional pricing and your specific travel preferences.
          </p>

        </div>

        <div className="md:w-1/2 w-full bg-white/10 backdrop-blur-xl rounded-3xl p-8">

          <div className="flex justify-between items-end mb-8 pb-6 border-b border-white/20">

            <div>
              <h4 className="font-headline-md">
                3 Days in Goa
              </h4>

              <span className="text-sm opacity-60">
                Premium Tier • 2 Travelers
              </span>
            </div>

            <div className="text-right">
              <span className="block text-sm opacity-60">
                Total est.
              </span>

              <span className="font-headline-lg text-secondary-fixed-dim">
                ₹42,500
              </span>
            </div>

          </div>

          <div className="space-y-6">

            {items.map(([icon, name, price, width]) => (
              <div
                key={name}
                className="flex items-center justify-between"
              >

                <div className="flex items-center gap-4">

                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">
                      {icon}
                    </span>
                  </div>

                  <span>{name}</span>

                </div>

                <div className="flex items-center gap-4 w-1/2">

                  <div className="h-1 bg-white/20 rounded-full flex-1">
                    <div
                      className="h-full bg-white rounded-full"
                      style={{ width }}
                    />
                  </div>

                  <span className="w-20 text-right">
                    {price}
                  </span>

                </div>

              </div>
            ))}

          </div>

        </div>

      </div>

    </section>
  );
}
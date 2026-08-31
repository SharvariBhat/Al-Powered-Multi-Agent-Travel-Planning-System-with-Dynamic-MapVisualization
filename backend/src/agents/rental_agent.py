from src.agents.base_agent import BaseAgent
class RentalAgent(BaseAgent):
    @property
    def name(self):
        return "rental"
    def build_prompt(self, data):
        """
        data = {
            "destination": "Goa",
            "num_days": 3,
            "num_people": 2,
            "budget_pref": "moderate",
        }
        """
        dest = data.get("destination", "the destination")
        days = data.get("num_days", 3)
        people = data.get("num_people", 2)
        budget = data.get("budget_pref", "moderate")
        return f"""You are a local vehicle rental expert for {dest}, India.
Trip details:
- Destination: {dest}
- Duration: {days} days
- People: {people}
- Budget: {budget}
Generate realistic local vehicle rental options available in {dest}.
Return a JSON array with these categories of vehicles:
1. Scooters/Bikes — Activa, Pulsar, Royal Enfield Bullet, etc.
2. Cars — Hatchback (Swift/i10), Sedan (Dzire), SUV (Innova/Ertiga)
3. Cabs — Per km rate options
Each item should have:
- "type": "bike" / "car" / "cab"
- "name": "Honda Activa 125" or "Maruti Swift" etc.
- "pricePerDay": price in INR (realistic for {budget} tier)
- "deposit": security deposit in INR
- "fuelType": "petrol" / "diesel" / "electric"
- "mileage": "40 kmpl" etc.
- "bestFor": "Solo riders" / "Couples" / "Families" etc.
- "includes": ["Helmet", "Insurance"] etc.
- "tip": useful rental tip
Return 6-8 options covering all types. Return ONLY the JSON array."""
    def parse_response(self, raw_text, data):
        rentals = self.extract_json(raw_text)
        return {"rentals": rentals}
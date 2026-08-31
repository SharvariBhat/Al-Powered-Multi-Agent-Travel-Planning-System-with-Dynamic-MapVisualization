from src.agents.rental_agent import RentalAgent
from src.utils.api_error import ApiError
async def get_rentals(destination, num_days, num_people, budget_pref):
    agent = RentalAgent()
    result = await agent.execute({
        "destination": destination,
        "num_days": num_days,
        "num_people": num_people,
        "budget_pref": budget_pref,
    })
    return result["rentals"]
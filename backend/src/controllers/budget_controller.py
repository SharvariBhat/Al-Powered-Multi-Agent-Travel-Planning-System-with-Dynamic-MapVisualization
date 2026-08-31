
from src.agents.budget_agent import BudgetAgent
from src.utils.api_error import ApiError
async def calculate_budget(destination, num_days, num_people, budget_pref,
                           stay, transport, rental, places):
                           
    agent = BudgetAgent()
    result = await agent.execute({
        "destination": destination,
        "num_days": num_days,
        "num_people": num_people,
        "budget_pref": budget_pref,
        "stay": stay or {},
        "transport": transport or {},
        "rental": rental or {},
        "places": places or [],
    })
    return result["budget"]

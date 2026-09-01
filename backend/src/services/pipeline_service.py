import httpx
from src.config.socket import emit_agent_progress, sio
from src.config.logger import logger
# Import all agents and helper services
from src.agents.route_planner import RoutePlannerAgent
from src.services.osrm_service import get_road_route
from src.controllers.stay_controller import get_stays
from src.controllers.poi_controller import get_nearby_pois
from src.controllers.itinerary_controller import build_itinerary
from src.controllers.transport_controller import get_transport_options
from src.controllers.rental_controller import get_rentals
from src.controllers.budget_controller import calculate_budget


async def run_full_pipeline(sid: str, payload: dict, http_client: httpx.AsyncClient):
    """
    Executes all 7 agents sequentially, emitting live updates to socket client `sid`.
    payload = {
        "places": [{"name": "...", "coordinates": [lng, lat], "category": "..."}, ...],
        "origin": "Bangalore",
        "num_days": 3,
        "num_people": 2,
        "budget_pref": "moderate",
        "destination": "Goa"
    }
    """
    places = payload.get("places", [])
    origin = payload.get("origin", "Bangalore")
    num_days = payload.get("num_days", 3)
    num_people = payload.get("num_people", 2)
    budget_pref = payload.get("budget_pref", "moderate")
    destination = payload.get("destination", "Goa")
    try:
        # ----------------------------------------------------
        # Step 1: Route Planner Agent + OSRM Road Route
        # ----------------------------------------------------
        await emit_agent_progress(sid, "route_planner", "running")
        route_agent = RoutePlannerAgent()
        route_res = await route_agent.execute({"places": places})
        optimal_order = route_res["optimal_order"]
        ordered_coords = [p["coordinates"] for p in optimal_order]
        road_route = await get_road_route(ordered_coords, http_client)
        route_data = {
            "optimal_order": optimal_order,
            "geojson": road_route["geojson"],
            "total_distance_km": road_route["total_distance_km"],
            "total_duration_minutes": road_route["total_duration_minutes"],
            "segments": road_route["segments"],
        }
        await emit_agent_progress(sid, "route_planner", "completed", route_data)
        # ----------------------------------------------------
        # Step 2: Stay Recommender Agent
        # ----------------------------------------------------
        await emit_agent_progress(sid, "stay_recommender", "running")
        stays = await get_stays(places, budget_pref, num_days, num_people, http_client)
        top_stay = stays[0] if stays else {"name": "Recommended Hotel", "pricePerNight": 2500, "lat": places[0]["coordinates"][1], "lng": places[0]["coordinates"][0]}
        await emit_agent_progress(sid, "stay_recommender", "completed", {"stays": stays, "selectedStay": top_stay})
        # ----------------------------------------------------
        # Step 3: POI Explorer Agent
        # ----------------------------------------------------
        await emit_agent_progress(sid, "poi_explorer", "running")
        pois = await get_nearby_pois(top_stay, places, destination, http_client)
        await emit_agent_progress(sid, "poi_explorer", "completed", pois)
        # ----------------------------------------------------
        # Step 4: Itinerary Builder Agent
        # ----------------------------------------------------
        await emit_agent_progress(sid, "itinerary_builder", "running")
        itinerary = await build_itinerary(places, pois[:5], num_days, top_stay.get("name", "Hotel"))
        await emit_agent_progress(sid, "itinerary_builder", "completed", itinerary)
        # ----------------------------------------------------
        # Step 5: Travel Route Agent (Transport)
        # ----------------------------------------------------
        await emit_agent_progress(sid, "travel_route", "running")
        dest_center = places[0]["coordinates"]
        transport = await get_transport_options(origin, dest_center[1], dest_center[0], destination, http_client)
        await emit_agent_progress(sid, "travel_route", "completed", transport)
        # ----------------------------------------------------
        # Step 6: Rental Agent
        # ----------------------------------------------------
        await emit_agent_progress(sid, "rental", "running")
        rentals = await get_rentals(destination, num_days, num_people, budget_pref)
        if isinstance(rentals, dict) and "rentals" in rentals:
            rentals = rentals["rentals"]
        if not isinstance(rentals, list):
            rentals = []
        top_rental = rentals[0] if (isinstance(rentals, list) and len(rentals) > 0 and isinstance(rentals[0], dict)) else {"name": "Honda Activa", "pricePerDay": 400}
        await emit_agent_progress(sid, "rental", "completed", rentals)
        # ----------------------------------------------------
        # Step 7: Budget Agent
        # ----------------------------------------------------
        await emit_agent_progress(sid, "budget", "running")
        stay_name = top_stay.get("name", "Hotel") if isinstance(top_stay, dict) else "Hotel"
        stay_price = (
            top_stay.get("price_per_night_inr")
            or top_stay.get("pricePerNight")
            or 2500
        ) if isinstance(top_stay, dict) else 2500

        tr_options = transport.get("options", []) if isinstance(transport, dict) else []
        first_tr = tr_options[0] if (isinstance(tr_options, list) and len(tr_options) > 0 and isinstance(tr_options[0], dict)) else {}

        rental_name = top_rental.get("name", "Activa") if isinstance(top_rental, dict) else "Activa"
        rental_price = (
            top_rental.get("pricePerDay")
            or top_rental.get("price_per_day")
            or 400
        ) if isinstance(top_rental, dict) else 400

        budget = await calculate_budget(
            destination, num_days, num_people, budget_pref,
            stay={"name": stay_name, "pricePerNight": stay_price},
            transport={"mode": first_tr.get("mode", "train"), "price_range": first_tr.get("price_range", "₹1000")},
            rental={"name": rental_name, "pricePerDay": rental_price},
            places=[p.get("name", "Spot") for p in places if isinstance(p, dict)],
        )
        await emit_agent_progress(sid, "budget", "completed", budget)
        logger.info(f"🎉 Full pipeline completed for SID {sid}")
        await sio.emit("pipelineComplete", {"message": "All 7 agents finished successfully!"}, to=sid)
    except Exception as e:
        logger.error(f"❌ Pipeline failed: {e}")
        await sio.emit("pipelineError", {"error": str(e)}, to=sid)
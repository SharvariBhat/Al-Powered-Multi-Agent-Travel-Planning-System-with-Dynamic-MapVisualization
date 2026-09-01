// StayDrawer.jsx — Full-fidelity hotel detail drawer matching Stitch design screen ae8b78826cf74f8e8f399196ce863670
import { useEffect, useState } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const haversineDistanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

export default function StayDrawer({ stay, onClose, onSelect }) {
  const selectedStay = useTripStore((s) => s.selectedStay);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces || []);
  const nearbyPois = useTripStore((s) => s.nearbyPois || []);
  const exploredNearbyStayKeys = useTripStore((s) => s.exploredNearbyStayKeys || []);
  const setNearbyPois = useTripStore((s) => s.setNearbyPois);
  const setExploredNearbyStayKey = useTripStore((s) => s.setExploredNearbyStayKey);
  const map = useMapStore((s) => s.map);
  const destination = useMapStore((s) => s.destination);
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [distanceResult, setDistanceResult] = useState([]);

  useEffect(() => {
    setDistanceResult([]);
    setDistanceLoading(false);
  }, [stay?.name, stay?.lat, stay?.lng]);

  if (!stay) return null;

  const isSelected =
    selectedStay?.name === stay.name &&
    selectedStay?.lat === stay.lat &&
    selectedStay?.lng === stay.lng;

  const score = Number(stay.centralityScore ?? 85);
  const rating = Number(stay.rating ?? 4.8);
  const price = stay.price_per_night_inr ?? stay.pricePerNight ?? 4500;
  const avgDistance = stay.average_distance_km ?? stay.distanceKm ?? 3.2;

  const perPlaceDistances = distanceResult;

  const destinationCenter = destination?.center;
  const destinationLat = destinationCenter?.[1] ?? destination?.lat ?? null;
  const destinationLng = destinationCenter?.[0] ?? destination?.lon ?? null;
  const destinationDistance =
    stay.lat != null && stay.lng != null && destinationLat != null && destinationLng != null
      ? haversineDistanceKm(stay.lat, stay.lng, destinationLat, destinationLng)
      : null;

  const handleCalculateDistances = async () => {
    if (!selectedPlaces.length || !stay || stay.lat == null || stay.lng == null) return;

    setDistanceLoading(true);
    try {
      const allDistances = [];

      for (const place of selectedPlaces) {
        if (!place?.coordinates) continue;

        const [placeLng, placeLat] = place.coordinates;
        const routeResponse = await api.post('/api/trip/route', {
          places: [
            { name: place.name, coordinates: [placeLng, placeLat] },
            { name: stay.name || 'Selected stay', coordinates: [stay.lng, stay.lat] },
          ],
        });

        const routeData = routeResponse.data || routeResponse;
        const distanceKm = Number(routeData?.total_distance_km ?? routeData?.data?.total_distance_km ?? 0);

        allDistances.push({
          place: place.name,
          distance_km: Number(distanceKm.toFixed(1)),
        });
      }

      setDistanceResult(allDistances);
    } catch (error) {
      console.error('Failed to calculate stay distances:', error);
      setDistanceResult(
        selectedPlaces
          .filter((place) => place?.coordinates)
          .map((place) => {
            const [lng, lat] = place.coordinates;
            const distance = haversineDistanceKm(stay.lat, stay.lng, lat, lng);
            return {
              place: place.name,
              distance_km: Number(distance.toFixed(1)),
            };
          })
      );
    } finally {
      setDistanceLoading(false);
    }
  };

  const handleNavigate = () => {
    if (stay.lat == null || stay.lng == null) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${stay.lat},${stay.lng}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleFocusOnMap = () => {
    if (!map || stay.lat == null || stay.lng == null) return;
    map.flyTo([stay.lat, stay.lng], 16, { animate: true, duration: 1.5 });
  };

  const stayKey = `${stay.name ?? 'stay'}-${stay.lat ?? 'na'}-${stay.lng ?? 'na'}`;
  const hasExploredNearby = exploredNearbyStayKeys.includes(stayKey) || (selectedStay?.name === stay.name && nearbyPois.length > 0);

  const handleExploreNearby = async () => {
    if (!stay || !selectedPlaces.length || hasExploredNearby) return;

    setExploreLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      const res = await api.post('/api/trip/pois', {
        stay: { name: stay.name, lat: stay.lat, lng: stay.lng },
        places,
        destination: destination?.place_name?.split(',')[0] || 'India',
      });

      const data = res.data || res;
      setNearbyPois(Array.isArray(data) ? data : []);
      setExploredNearbyStayKey(stayKey);
    } catch (error) {
      console.error('POI exploration failed:', error);
      alert('Could not explore nearby attractions. Try again.');
    } finally {
      setExploreLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-surface-container-lowest z-50 shadow-2xl flex flex-col pt-20 md:pt-0 animate-fade-in border-l border-outline-variant/30">
      {/* Header Image Area with Gradient Overlays */}
      <div className="relative h-64 shrink-0 bg-primary overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuCpPjGUEQl-2kIahDD0TsceAZAQABuC5XzBPFRX_UXHWpiJutNuVuIJVKVl8Z20V2OAjXBE5BxQDH9uU8nkoWDlRyXt6fyfVLMUbklMH4_-SAAyfP1yXuGC80nwTGrvHz_rKN9xDYa0ITtmWhd6rIea-tCxde399Zk0glO0aLSkGmg1tq8rJOfxNTSpef2uDU8jTU8aZHmfWeE4C17DrNP0UwJ1rujIBaISnBSdgb0Ea0u1mf3rpzHnVg')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/30 to-transparent" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 w-9 h-9 bg-surface-container-lowest/30 backdrop-blur-md rounded-full flex items-center justify-center text-on-primary hover:bg-surface-container-lowest/50 transition-colors focus:outline-none cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Image Overlay Header Text */}
        <div className="absolute bottom-5 left-6 right-6">
          <div className="flex justify-between items-end">
            <div>
              <div className="flex items-center gap-1 text-tertiary-fixed mb-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                ))}
                <span className="material-symbols-outlined text-[16px]">star_half</span>
                <span className="font-inter text-label-sm text-on-primary ml-1">({rating.toFixed(1)})</span>
              </div>
              <h2 className="font-epilogue text-headline-xl text-on-primary leading-tight font-bold">
                {stay.name || 'Boutique Stay'}
              </h2>
            </div>
            <div className="text-right">
              <div className="font-epilogue text-headline-lg text-on-primary font-bold">
                ₹{Number(price).toLocaleString('en-IN')}
              </div>
              <div className="font-inter text-label-sm text-on-primary/80">per night</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-grow overflow-y-auto p-6 space-y-6">
        {/* AI Recommendation Card ("Why this stay?") */}
        <div className="bg-surface-container-low rounded-2xl p-5 border-l-4 border-secondary relative overflow-hidden">
          <div className="flex items-start gap-3 relative z-10">
            <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_awesome
            </span>
            <div>
              <h4 className="font-inter text-label-md text-on-surface font-semibold mb-1">Why this stay?</h4>
              <p className="font-inter text-body-md text-on-surface-variant italic leading-relaxed">
                "{stay.reason || `Centrally located with a ${score}/100 location score relative to your selected places, minimizing driving detours.`}"
              </p>
            </div>
          </div>
        </div>

        {/* Centrality and Distance */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              Centrality Score
            </span>
            <p className="font-epilogue text-headline-lg text-primary font-bold">
              {score}<span className="text-sm font-normal text-on-surface-variant">/100</span>
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
            <span className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">
              {destinationDistance != null ? 'Distance to Destination' : 'Avg. Detour Distance'}
            </span>
            <p className="font-epilogue text-headline-lg text-primary font-bold">
              {destinationDistance != null
                ? `${Number(destinationDistance).toFixed(1)}`
                : `${Number(avgDistance).toFixed(1)}`} <span className="text-sm font-normal text-on-surface-variant">km</span>
            </p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-y-4 gap-x-4 py-4 border-y border-outline-variant/30">
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Check-in</div>
            <div className="font-inter text-body-md font-semibold text-on-surface">2:00 PM</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Check-out</div>
            <div className="font-inter text-body-md font-semibold text-on-surface">11:00 AM</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Type</div>
            <div className="font-inter text-body-md font-semibold text-on-surface capitalize">{stay.type?.replace('_', ' ') || 'Hotel'}</div>
          </div>
          <div>
            <div className="font-inter text-label-sm text-on-surface-variant uppercase tracking-wider mb-0.5">Cancellation</div>
            <div className="font-inter text-body-md font-semibold text-secondary">Free cancellation</div>
          </div>
        </div>

        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="font-epilogue text-headline-md text-on-surface font-bold">Distance to selected places</h3>
            <button
              type="button"
              onClick={handleCalculateDistances}
              disabled={distanceLoading}
              className="px-3 py-1.5 rounded-full bg-secondary text-on-secondary text-[11px] font-semibold uppercase tracking-wider shadow-sm hover:bg-secondary-container hover:text-on-secondary-container transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {distanceLoading ? 'Calculating...' : 'Calculate'}
            </button>
          </div>

          {perPlaceDistances.length > 0 ? (
            <div className="space-y-2">
              {perPlaceDistances.map((item) => (
                <div key={item.place} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-inter text-on-surface-variant truncate">{item.place}</span>
                  <span className="font-inter font-semibold text-on-surface whitespace-nowrap">
                    {Number(item.distance_km ?? item.distanceKm ?? 0).toFixed(1)} km
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-inter text-body-md text-on-surface-variant">
              Click calculate to measure this stay against each selected place.
            </p>
          )}
        </div>

        {/* Amenities */}
        <div>
          <h3 className="font-epilogue text-headline-md text-on-surface font-bold mb-3">Amenities</h3>
          <div className="grid grid-cols-2 gap-3 text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">wifi</span>
              <span className="font-inter text-body-md">High-speed WiFi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">pool</span>
              <span className="font-inter text-body-md">Swimming Pool</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">restaurant</span>
              <span className="font-inter text-body-md">Dining & Bar</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">spa</span>
              <span className="font-inter text-body-md">Spa & Wellness</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Actions */}
      <div className="p-5 bg-surface-container-lowest border-t border-outline-variant/30 shrink-0 space-y-2">
        <button
          onClick={handleExploreNearby}
          disabled={exploreLoading || !selectedPlaces.length || hasExploredNearby}
          className="w-full py-3 rounded-full font-inter text-label-sm uppercase tracking-wider font-semibold bg-primary text-on-primary hover:bg-inverse-surface transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-[18px]">travel_explore</span>
          <span>{hasExploredNearby ? 'Nearby Attractions Added' : exploreLoading ? 'Exploring Nearby...' : 'Explore Nearby Attractions'}</span>
        </button>

        <button
          onClick={handleNavigate}
          className="w-full py-3 rounded-full font-inter text-label-sm uppercase tracking-wider font-semibold bg-surface-container-low hover:bg-surface-container text-primary transition-all flex items-center justify-center gap-2 cursor-pointer border border-outline-variant/30"
        >
          <span className="material-symbols-outlined text-[18px]">directions</span>
          <span>Open Google Maps Directions</span>
        </button>

        <div className="flex gap-2">
          <button
            onClick={handleFocusOnMap}
            className="flex-1 py-3 rounded-full font-inter text-label-sm font-semibold bg-surface-container-low hover:bg-surface-container text-primary transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">center_focus_strong</span>
            <span>Locate</span>
          </button>

          <button
            onClick={() => onSelect(stay)}
            disabled={isSelected}
            className="flex-2 py-3 rounded-full font-inter text-label-md font-semibold bg-secondary text-on-secondary shadow-md hover:bg-secondary-container hover:text-on-secondary-container transition-all cursor-pointer disabled:opacity-75 disabled:cursor-default"
          >
            {isSelected ? '✓ Selected Stay' : 'Select for Itinerary'}
          </button>
        </div>
      </div>
    </div>
  );
}
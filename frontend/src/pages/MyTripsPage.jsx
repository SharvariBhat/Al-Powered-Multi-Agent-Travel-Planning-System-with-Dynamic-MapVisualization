// MyTripsPage.jsx
// Stitch-matched itinerary / My Trips page
// Keeps existing backend + Zustand + Socket.IO integration.

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';
import Footer from '../components/Footer';

let socket = null;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const getDestinationName = (destination) => {
  if (!destination) return 'Goa';

  if (destination.place_name) {
    return destination.place_name.split(',')[0];
  }

  if (destination.name) {
    return destination.name;
  }

  return 'Goa';
};

const formatDuration = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    if (value < 60) return `${value}m`;

    const hours = Math.floor(value / 60);
    const minutes = value % 60;

    if (minutes === 0) return `${hours}h`;

    return `${hours}h ${minutes}m`;
  }

  return null;
};

const getDayStops = (day) => {
  return Array.isArray(day?.stops) ? day.stops : [];
};

const getStopDuration = (stop) => {
  return (
    stop?.duration ||
    stop?.duration_minutes ||
    stop?.visit_duration ||
    null
  );
};

const getTravelDuration = (stop) => {
  return (
    stop?.travel_duration ||
    stop?.travel_time ||
    stop?.travel_duration_minutes ||
    stop?.transit_duration ||
    null
  );
};

const getDayActivityDuration = (day) => {
  return (
    day?.activity_duration ||
    day?.activities_duration ||
    day?.total_activity_duration ||
    null
  );
};

const getDayTravelDuration = (day) => {
  return (
    day?.travel_duration ||
    day?.total_travel_duration ||
    day?.travel_time ||
    null
  );
};

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function MyTripsPage() {
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [stepsDone, setStepsDone] = useState([]);

  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [itineraryError, setItineraryError] = useState('');

  const [selectedDay, setSelectedDay] = useState(1);

  const navigate = useNavigate();

  /* ------------------------------------------------------------------------ */
  /* Zustand                                                                  */
  /* ------------------------------------------------------------------------ */

  const itinerary = useTripStore((s) => s.itinerary) || [];

  const setItinerary = useTripStore((s) => s.setItinerary);

  const selectedPlaces =
    useTripStore((s) => s.selectedPlaces) || [];

  const selectedStay =
    useTripStore((s) => s.selectedStay);

  const nearbyPois =
    useTripStore((s) => s.nearbyPois) || [];

  const recommendedStays =
    useTripStore((s) => s.recommendedStays) || [];

  const numDays =
    useTripStore((s) => s.numDays) || 3;

  const numPeople =
    useTripStore((s) => s.numPeople) || 2;

  const setNumDays =
    useTripStore((s) => s.setNumDays);

  const setNumPeople =
    useTripStore((s) => s.setNumPeople);

  const setRoute =
    useTripStore((s) => s.setRoute);

  const setRecommendedStays =
    useTripStore((s) => s.setRecommendedStays);

  const setSelectedStay =
    useTripStore((s) => s.setSelectedStay);

  const setNearbyPois =
    useTripStore((s) => s.setNearbyPois);

  const setTransportOptions =
    useTripStore((s) => s.setTransportOptions);

  const setRentalOptions =
    useTripStore((s) => s.setRentalOptions);

  const setBudgetBreakdown =
    useTripStore((s) => s.setBudgetBreakdown);

  const destination =
    useMapStore((s) => s.destination);

  const activeStay =
    selectedStay ||
    (recommendedStays.length > 0
      ? recommendedStays[0]
      : null);

  const destinationName =
    getDestinationName(destination);

  const handleDaysChange = (delta) => {
    setNumDays(Math.min(10, Math.max(1, (numDays || 3) + delta)));
  };

  const handlePeopleChange = (delta) => {
    setNumPeople(Math.min(10, Math.max(1, (numPeople || 2) + delta)));
  };

  /* ------------------------------------------------------------------------ */
  /* Socket.IO                                                                */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    socket = io(import.meta.env.VITE_API_URL || '/', {
      transports: ['websocket', 'polling'],
    });

    socket.on(
      'agentUpdate',
      ({ agent, status, data }) => {
        if (status !== 'completed' || !data) return;

        setStepsDone((prev) => [
          ...new Set([...prev, agent]),
        ]);

        if (agent === 'route_planner') {
          setRoute(data);
        }

        if (agent === 'stay_recommender') {
          setRecommendedStays(data.stays || []);

          if (data.selectedStay) {
            setSelectedStay(data.selectedStay);
          }
        }

        if (agent === 'poi_explorer') {
          setNearbyPois(data || []);
        }

        if (agent === 'itinerary_builder') {
          setItinerary(
            Array.isArray(data)
              ? data
              : data.itinerary || []
          );
        }

        if (agent === 'travel_route') {
          setTransportOptions(
            data.options || []
          );
        }

        if (agent === 'rental') {
          setRentalOptions(data);
        }

        if (agent === 'budget') {
          setBudgetBreakdown(data);
        }
      }
    );

    socket.on('pipelineComplete', () => {
      setPipelineRunning(false);
    });

    return () => {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, [
    setRoute,
    setRecommendedStays,
    setSelectedStay,
    setNearbyPois,
    setTransportOptions,
    setRentalOptions,
    setBudgetBreakdown,
    setItinerary,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Auto Plan                                                                */
  /* ------------------------------------------------------------------------ */

  const handleAutoPlan = () => {
    if (selectedPlaces.length < 2) {
      alert(
        'Please pick at least 2 places in the Planner or Explore page first!'
      );

      navigate('/plan');
      return;
    }

    if (!socket) return;

    setPipelineRunning(true);
    setStepsDone([]);

    socket.emit('planTrip', {
      places: selectedPlaces,

      origin: 'Bangalore',

      num_days: numDays,

      num_people: numPeople,

      budget_pref: 'moderate',

      destination: destinationName,
    });
  };

  /* ------------------------------------------------------------------------ */
  /* Generate Itinerary                                                       */
  /* ------------------------------------------------------------------------ */

  const handleGenerateItinerary = async ({
    silent = false,
  } = {}) => {
    if (
      !selectedPlaces ||
      selectedPlaces.length === 0
    ) {
      if (!silent) {
        alert(
          'Please select at least one place before generating the itinerary.'
        );
      }

      return;
    }

    setItineraryLoading(true);
    setItineraryError('');

    try {
      const places = selectedPlaces.map((place) => ({
        name: place.name,
        category:
          place.category || 'attraction',
      }));

      const pois = nearbyPois
        .slice(0, 6)
        .map((poi) => ({
          name: poi.name,
          category:
            poi.category || 'attraction',
        }));

      const stayName =
        activeStay?.name || 'the hotel';

      const response = await api.post(
        '/api/trip/itinerary',
        {
          places,

          pois,

          num_days: numDays,

          stay_name: stayName,
        }
      );

      const data =
        response?.data ||
        response ||
        [];

      const normalizedItinerary =
        Array.isArray(data)
          ? data
          : data.itinerary || [];

      setItinerary(
        normalizedItinerary
      );
    } catch (error) {
      console.error(
        'Itinerary generation failed:',
        error
      );

      const message =
        error?.response?.data?.detail ||
        error?.message ||
        'Could not generate the itinerary. Please try again.';

      setItineraryError(message);

      if (!silent) {
        alert(message);
      }
    } finally {
      setItineraryLoading(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Automatically generate if needed                                         */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (
      !selectedPlaces ||
      selectedPlaces.length === 0 ||
      !activeStay
    ) {
      return;
    }

    if (
      Array.isArray(itinerary) &&
      itinerary.length > 0
    ) {
      return;
    }

    handleGenerateItinerary({
      silent: true,
    });

    // Intentionally triggered when itinerary prerequisites change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedPlaces,
    activeStay,
    numDays,
    nearbyPois,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Keep selected day valid                                                  */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!itinerary.length) return;

    const exists = itinerary.some(
      (day) =>
        Number(day.day) ===
        Number(selectedDay)
    );

    if (!exists) {
      setSelectedDay(
        Number(itinerary[0].day)
      );
    }
  }, [itinerary, selectedDay]);

  /* ------------------------------------------------------------------------ */
  /* Current Day                                                               */
  /* ------------------------------------------------------------------------ */

  const currentDay =
    itinerary.find(
      (day) =>
        Number(day.day) ===
        Number(selectedDay)
    ) || itinerary[0] || null;

  const currentStops =
    getDayStops(currentDay);

  /* ------------------------------------------------------------------------ */
  /* Smart suggestion                                                         */
  /* ------------------------------------------------------------------------ */

  /*
   * IMPORTANT:
   *
   * We only show the Smart Suggestion UI when the backend
   * actually provides a suggestion.
   *
   * We do NOT invent a suggestion such as:
   * "Move Aguada Fort to afternoon"
   *
   * unless the backend sends it.
   */

  const smartSuggestion =
    currentDay?.smart_suggestion ||
    currentDay?.smartSuggestion ||
    currentDay?.suggestion ||
    null;

  const suggestionText =
    typeof smartSuggestion === 'string'
      ? smartSuggestion
      : smartSuggestion?.message ||
        smartSuggestion?.text ||
        null;

  const suggestionCanApply =
    !!smartSuggestion &&
    typeof smartSuggestion === 'object' &&
    (
      Number.isInteger(
        smartSuggestion.from_index
      ) ||
      Number.isInteger(
        smartSuggestion.to_index
      )
    );

  const handleApplySuggestion = () => {
    if (
      !suggestionCanApply ||
      !currentDay
    ) {
      return;
    }

    const fromIndex =
      Number.isInteger(
        smartSuggestion.from_index
      )
        ? smartSuggestion.from_index
        : null;

    const toIndex =
      Number.isInteger(
        smartSuggestion.to_index
      )
        ? smartSuggestion.to_index
        : null;

    if (
      fromIndex === null ||
      toIndex === null ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= currentStops.length ||
      toIndex >= currentStops.length
    ) {
      return;
    }

    const updatedStops = [
      ...currentStops,
    ];

    const [movedStop] =
      updatedStops.splice(
        fromIndex,
        1
      );

    updatedStops.splice(
      toIndex,
      0,
      movedStop
    );

    const updatedItinerary =
      itinerary.map((day) => {
        if (
          Number(day.day) !==
          Number(currentDay.day)
        ) {
          return day;
        }

        return {
          ...day,
          stops: updatedStops,
        };
      });

    setItinerary(
      updatedItinerary
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="min-h-screen w-full bg-background pt-20">
      {/* ================================================================== */}
      {/* HEADER                                                             */}
      {/* ================================================================== */}

      <section className="border-b border-outline-variant/30 bg-surface-container-low/70">
        <div className="mx-auto flex max-w-container-max flex-col gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between md:px-margin-desktop">
          <div>
            <span className="mb-1 block font-inter text-label-sm font-semibold uppercase tracking-widest text-secondary">
              Curated Daily Timeline
            </span>

            <h1 className="font-epilogue text-headline-xl font-bold text-primary">
              Your Trip, Day by Day
            </h1>

            <p className="mt-1 font-inter text-body-md text-on-surface-variant">
              {destinationName} • {numDays} Days •{' '}
              {numPeople} Travelers
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                navigate('/plan')
              }
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant/40 bg-surface px-5 py-2.5 font-inter text-label-sm font-semibold text-primary transition-all hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[17px]">
                map
              </span>

              <span>
                Edit on Map
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleGenerateItinerary()
              }
              disabled={
                itineraryLoading ||
                pipelineRunning
              }
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-6 py-2.5 font-inter text-label-sm font-semibold text-on-secondary shadow-md transition-all hover:bg-secondary-container hover:text-on-secondary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                auto_awesome
              </span>

              <span>
                {itineraryLoading
                  ? 'Generating...'
                  : 'Generate Itinerary'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleAutoPlan}
              disabled={pipelineRunning}
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-6 py-2.5 font-inter text-label-sm font-semibold text-on-secondary shadow-md transition-all hover:bg-secondary-container hover:text-on-secondary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                auto_awesome
              </span>

              <span>
                {pipelineRunning
                  ? 'Optimizing...'
                  : 'Auto-Plan Entire Trip'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* ERROR                                                              */}
      {/* ================================================================== */}

      {itineraryError && (
        <div className="mx-auto max-w-container-max px-6 pt-6 md:px-margin-desktop">
          <div className="rounded-2xl border border-error/40 bg-error-container/20 px-4 py-3 text-sm text-error">
            {itineraryError}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* PAGE INTRO                                                         */}
      {/* ================================================================== */}

      <main className="w-full">
        <div className="mx-auto max-w-container-max px-6 py-8 md:px-margin-desktop md:py-10">
          <h2 className="font-epilogue text-headline-xl font-bold text-primary">
            Plan your trip
          </h2>

          <p className="mt-1 max-w-2xl font-inter text-body-lg text-on-surface-variant">
            Let&apos;s turn your selected places
            into the perfect day-by-day journey.
          </p>
        </div>

        {/* ================================================================== */}
        {/* TRIP SUMMARY                                                       */}
        {/* ================================================================== */}

        <div className="mx-auto mb-8 max-w-container-max border-b border-outline-variant/30 px-6 pb-4 md:px-margin-desktop">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 font-inter text-label-md text-on-surface-variant">
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">
                location_on
              </span>

              {destinationName}
            </span>

            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">
                hotel
              </span>

              {activeStay?.name ||
                'No stay selected'}
            </span>

            <div className="flex items-center gap-3 rounded-lg border border-outline-variant/30 bg-surface-container-low px-3 py-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant">
                Travelers
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePeopleChange(-1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-outline-variant/40 bg-surface text-on-surface-variant transition-all hover:text-primary"
                  aria-label="Decrease travelers"
                >
                  <span className="material-symbols-outlined text-[14px]">remove</span>
                </button>

                <span className="min-w-[24px] text-center font-inter text-label-md font-semibold text-primary">
                  {numPeople}
                </span>

                <button
                  type="button"
                  onClick={() => handlePeopleChange(1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-outline-variant/40 bg-surface text-on-surface-variant transition-all hover:text-primary"
                  aria-label="Increase travelers"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-outline-variant/30 bg-surface-container-low px-3 py-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant">
                Duration
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDaysChange(-1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-outline-variant/40 bg-surface text-on-surface-variant transition-all hover:text-primary"
                  aria-label="Decrease days"
                >
                  <span className="material-symbols-outlined text-[14px]">remove</span>
                </button>

                <span className="min-w-[24px] text-center font-inter text-label-md font-semibold text-primary">
                  {numDays}
                </span>

                <button
                  type="button"
                  onClick={() => handleDaysChange(1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-outline-variant/40 bg-surface text-on-surface-variant transition-all hover:text-primary"
                  aria-label="Increase days"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================== */}
        {/* MAIN CONTENT                                                       */}
        {/* ================================================================== */}

        <div className="mx-auto flex max-w-container-max gap-8 px-6 pb-32 md:px-margin-desktop">
          {/* ================================================================ */}
          {/* LEFT SIDEBAR                                                     */}
          {/* ================================================================ */}

          <aside className="hidden w-[250px] shrink-0 lg:block">
            <div className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-5">
              <h3 className="mb-4 font-inter text-label-md font-semibold text-primary">
                Selected Places (
                {selectedPlaces.length}
                )
              </h3>

              {selectedPlaces.length === 0 ? (
                <div className="py-3">
                  <p className="font-inter text-sm leading-5 text-on-surface-variant">
                    No places selected yet.
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/plan')
                    }
                    className="mt-4 w-full rounded-lg border border-primary py-2.5 font-inter text-sm font-semibold text-primary transition-all hover:bg-primary hover:text-on-primary"
                  >
                    Open Planner
                  </button>
                </div>
              ) : (
                <>
                  <ul className="flex flex-col gap-3">
                    {selectedPlaces.map(
                      (place, index) => (
                        <li
                          key={`${place.name}-${index}`}
                          className="flex items-start gap-3 font-inter text-sm text-primary"
                        >
                          <span className="material-symbols-outlined mt-[1px] text-[16px] text-secondary">
                            check_circle
                          </span>

                          <span className="leading-5">
                            {place.name}
                          </span>
                        </li>
                      )
                    )}
                  </ul>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/plan')
                    }
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-primary py-2.5 font-inter text-sm font-semibold text-primary transition-all hover:bg-primary hover:text-on-primary"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      refresh
                    </span>

                    Update Itinerary
                  </button>
                </>
              )}
            </div>
          </aside>

          {/* ================================================================ */}
          {/* ITINERARY                                                        */}
          {/* ================================================================ */}

          <section className="min-w-0 flex-1">
            {/* ============================================================ */}
            {/* LOADING                                                       */}
            {/* ============================================================ */}

            {itineraryLoading ? (
              <div className="rounded-3xl border border-outline-variant/30 bg-surface-container-lowest p-10 text-center shadow-sm">
                <span className="material-symbols-outlined mb-4 animate-spin text-[48px] text-secondary">
                  progress_activity
                </span>

                <h3 className="font-epilogue text-headline-md font-bold text-primary">
                  Generating your itinerary...
                </h3>

                <p className="mx-auto mt-2 max-w-md font-inter text-body-md text-on-surface-variant">
                  We&apos;re building the real
                  day-wise plan with your
                  selected stay, places, and
                  nearby attractions.
                </p>
              </div>
            ) : itinerary.length === 0 ? (
              /* ============================================================ */
              /* EMPTY STATE                                                  */
              /* ============================================================ */

              <div className="rounded-3xl border border-outline-variant/30 bg-surface-container-lowest p-10 text-center shadow-sm">
                <span className="material-symbols-outlined mb-4 text-[48px] text-secondary">
                  view_timeline
                </span>

                <h3 className="font-epilogue text-headline-md font-bold text-primary">
                  No Itinerary Generated Yet
                </h3>

                <p className="mx-auto mb-6 mt-2 max-w-md font-inter text-body-md text-on-surface-variant">
                  Select your favorite places
                  in the Planner and generate
                  your day-by-day plan.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/plan')
                  }
                  className="rounded-full bg-primary px-8 py-3.5 font-inter text-label-md font-semibold text-on-primary shadow-md transition-all hover:bg-inverse-surface"
                >
                  Open Map Planner
                </button>
              </div>
            ) : (
              <>
                {/* ========================================================== */}
                {/* DAY SELECTOR                                                */}
                {/* ========================================================== */}

                <div className="mb-8 flex gap-3 overflow-x-auto pb-2">
                  {itinerary.map((day) => {
                    const dayStops =
                      getDayStops(day);

                    const isSelected =
                      Number(day.day) ===
                      Number(selectedDay);

                    return (
                      <button
                        key={day.day}
                        type="button"
                        onClick={() =>
                          setSelectedDay(
                            Number(day.day)
                          )
                        }
                        className={`flex min-w-[170px] shrink-0 flex-col gap-1 rounded-xl px-5 py-4 text-left transition-all ${
                          isSelected
                            ? 'bg-secondary text-on-secondary shadow-sm'
                            : 'border border-outline-variant/30 bg-surface-container-low text-primary hover:bg-surface-container'
                        }`}
                      >
                        <span
                          className={`font-inter text-[11px] font-semibold uppercase tracking-[0.14em] ${
                            isSelected
                              ? 'opacity-90'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          Day {day.day}
                        </span>

                        <span className="font-epilogue text-[17px] font-semibold leading-tight">
                          {day.title ||
                            `Day ${day.day}`}
                        </span>

                        <span
                          className={`mt-1 font-inter text-xs ${
                            isSelected
                              ? 'opacity-80'
                              : 'text-on-surface-variant'
                          }`}
                        >
                          {dayStops.length}{' '}
                          {dayStops.length ===
                          1
                            ? 'stop'
                            : 'stops'}
                        </span>
                      </button>
                    );
                  })}

                  {/* Stitch-style add day card */}
                  <button
                    type="button"
                    disabled
                    title="Add another day from the trip planner"
                    className="flex min-w-[100px] shrink-0 cursor-not-allowed items-center justify-center rounded-xl border-2 border-dashed border-outline-variant/50 text-on-surface-variant opacity-80"
                  >
                    <span className="material-symbols-outlined">
                      add
                    </span>
                  </button>
                </div>

                {/* ========================================================== */}
                {/* CURRENT DAY HEADER                                           */}
                {/* ========================================================== */}

                {currentDay && (
                  <>
                    <div className="mb-8">
                      <h2 className="font-epilogue text-headline-lg font-semibold text-primary">
                        Day {currentDay.day}:{' '}
                        {currentDay.title ||
                          `Day ${currentDay.day}`}
                      </h2>

                      <div className="mt-3 flex flex-wrap items-center gap-3 font-inter text-xs text-on-surface-variant">
                        <span className="rounded-full bg-surface-container px-3 py-1">
                          {currentStops.length}{' '}
                          {currentStops.length ===
                          1
                            ? 'stop'
                            : 'stops'}
                        </span>

                        {getDayActivityDuration(
                          currentDay
                        ) && (
                          <>
                            <span>•</span>

                            <span>
                              {formatDuration(
                                getDayActivityDuration(
                                  currentDay
                                )
                              )}{' '}
                              activities
                            </span>
                          </>
                        )}

                        {getDayTravelDuration(
                          currentDay
                        ) && (
                          <>
                            <span>•</span>

                            <span>
                              {formatDuration(
                                getDayTravelDuration(
                                  currentDay
                                )
                              )}{' '}
                              travel
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* ======================================================== */}
                    {/* SMART SUGGESTION                                         */}
                    {/* ======================================================== */}

                    {suggestionText && (
                      <div className="mb-8 flex items-center justify-between gap-4 rounded-xl border border-outline-variant/30 bg-[#eef4fc] px-4 py-3.5">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="material-symbols-outlined mt-0.5 shrink-0 text-[19px] text-primary">
                            auto_awesome
                          </span>

                          <p className="font-inter text-sm leading-5 text-primary">
                            <span className="font-semibold">
                              Smart suggestion:
                            </span>{' '}
                            {suggestionText}
                          </p>
                        </div>

                        {suggestionCanApply && (
                          <button
                            type="button"
                            onClick={
                              handleApplySuggestion
                            }
                            className="shrink-0 rounded-full bg-primary px-4 py-1.5 font-inter text-xs font-semibold text-on-primary transition-all hover:bg-inverse-surface"
                          >
                            Apply
                          </button>
                        )}
                      </div>
                    )}

                    {/* ======================================================== */}
                    {/* TIMELINE                                                 */}
                    {/* ======================================================== */}

                    <div className="relative ml-2 border-l-2 border-surface-container-high pb-4">
                      {currentStops.length ===
                      0 ? (
                        <div className="ml-7 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-6">
                          <p className="font-inter text-sm text-on-surface-variant">
                            No stops were returned
                            for this day.
                          </p>
                        </div>
                      ) : (
                        currentStops.map(
                          (stop, index) => {
                            const travelDuration =
                              getTravelDuration(
                                stop
                              );

                            return (
                              <div
                                key={`${currentDay.day}-${stop.name || index}-${index}`}
                                className="relative"
                              >
                                {/* Timeline dot */}
                                <div className="absolute -left-[7px] top-5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-primary shadow-sm" />

                                {/* ================================================= */}
                                {/* STOP                                               */}
                                {/* ================================================= */}

                                <div className="flex gap-5 pb-9 pl-7">
                                  {/* Time */}
                                  <div className="w-[70px] shrink-0 pt-3 font-inter text-xs font-medium text-on-surface-variant">
                                    {stop.time ||
                                      stop.start_time ||
                                      '--:--'}
                                  </div>

                                  {/* Card */}
                                  <div className="min-w-0 flex-1 rounded-xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-sm transition-shadow hover:shadow-md">
                                    <div className="mb-2">
                                      <h3 className="font-epilogue text-[17px] font-semibold text-primary">
                                        {stop.name ||
                                          'Untitled stop'}
                                      </h3>

                                      {(stop.category ||
                                        getStopDuration(
                                          stop
                                        )) && (
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 font-inter text-[10px] font-semibold uppercase tracking-wider text-secondary">
                                          {stop.category && (
                                            <span>
                                              {
                                                stop.category
                                              }
                                            </span>
                                          )}

                                          {stop.category &&
                                            getStopDuration(
                                              stop
                                            ) && (
                                              <span>
                                                •
                                              </span>
                                            )}

                                          {getStopDuration(
                                            stop
                                          ) && (
                                            <span>
                                              {formatDuration(
                                                getStopDuration(
                                                  stop
                                                )
                                              )}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>

                                    {stop.activity && (
                                      <p className="font-inter text-sm leading-5 text-on-surface-variant">
                                        {
                                          stop.activity
                                        }
                                      </p>
                                    )}

                                    {stop.description && (
                                      <p className="font-inter text-sm leading-5 text-on-surface-variant">
                                        {
                                          stop.description
                                        }
                                      </p>
                                    )}

                                    {/* Tip */}
                                    {stop.tip && (
                                      <div className="mt-4 inline-flex items-start gap-2 rounded-lg border border-amber-200/60 bg-amber-50 px-3 py-1.5 font-inter text-xs font-medium text-amber-700">
                                        <span>
                                          💡
                                        </span>

                                        <span>
                                          {stop.tip}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* ================================================= */}
                                {/* TRAVEL BADGE                                      */}
                                {/* ================================================= */}

                                {index <
                                  currentStops.length -
                                    1 &&
                                  travelDuration && (
                                    <div className="absolute -left-[31px] bottom-[7px] flex items-center gap-1 rounded-md bg-surface-container px-1.5 py-0.5 font-inter text-[9px] text-on-surface-variant shadow-sm">
                                      <span className="material-symbols-outlined text-[10px]">
                                        directions_car
                                      </span>

                                      {formatDuration(
                                        travelDuration
                                      )}
                                    </div>
                                  )}
                              </div>
                            );
                          }
                        )
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      {/* ================================================================== */}
      {/* AUTO-PLAN OVERLAY                                                  */}
      {/* ================================================================== */}

      {pipelineRunning && (
        <div className="fixed inset-0 z-50 flex min-h-screen flex-col items-center justify-center bg-surface/95 px-8 backdrop-blur-xl">
          <div className="relative mb-8 flex h-20 w-20 items-center justify-center">
            <span className="material-symbols-outlined animate-spin text-[64px] text-secondary">
              progress_activity
            </span>
          </div>

          <h3 className="mb-4 text-center font-epilogue text-headline-lg font-bold text-primary">
            Crafting your perfect journey...
          </h3>

          <p className="mb-8 max-w-sm text-center font-inter text-body-md text-on-surface-variant">
            Seven AI agents are calculating
            routes, scoring hotels, and
            estimating budgets in real time.
          </p>

          <div className="w-full max-w-xs space-y-3">
            {[
              {
                id: 'route_planner',
                label: 'Optimizing Route with OSRM',
              },
              {
                id: 'stay_recommender',
                label: 'Scoring Accommodations',
              },
              {
                id: 'poi_explorer',
                label: 'Discovering Nearby Attractions',
              },
              {
                id: 'itinerary_builder',
                label: 'Generating Day-wise Schedule',
              },
              {
                id: 'travel_route',
                label: 'Checking Inter-city Transit',
              },
              {
                id: 'rental',
                label: 'Pricing Scooter & Car Rentals',
              },
              {
                id: 'budget',
                label: 'Finalizing Budget Calculation',
              },
            ].map((step) => {
              const isDone =
                stepsDone.includes(step.id);

              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 rounded-xl border p-2.5 transition-all ${
                    isDone
                      ? 'border-secondary/30 bg-secondary/10 text-secondary'
                      : 'border-outline-variant/30 bg-surface-container-low text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isDone
                      ? 'check_circle'
                      : 'pending'}
                  </span>

                  <span className="font-inter text-label-sm font-medium">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
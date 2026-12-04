import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import ExpandIcon from "../assets/icons/expand.svg?react";
import XMarkIcon from "../assets/icons/xmark.svg?react";
import "maplibre-gl/dist/maplibre-gl.css";

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface MapProps {
  routePoints: MapRoutePoint[];
  currentTime: number;
  isInfoCardOpen: boolean;
}

type Coordinates = [number, number];

export interface MapRoutePoint {
  time: number;
  coordinates: Coordinates;
}

const MAP_BEARING = -30;
const MAP_PITCH = 45;

function getPositionAtTime(routePoints: MapRoutePoint[], currentTime: number): Coordinates | null {
  if (routePoints.length === 0) return null;
  if (currentTime <= routePoints[0].time) return routePoints[0].coordinates;

  for (let index = 1; index < routePoints.length; index += 1) {
    const previous = routePoints[index - 1];
    const next = routePoints[index];
    if (currentTime <= next.time) {
      const progress = next.time === previous.time
        ? 1
        : (currentTime - previous.time) / (next.time - previous.time);
      return [
        previous.coordinates[0] + (next.coordinates[0] - previous.coordinates[0]) * progress,
        previous.coordinates[1] + (next.coordinates[1] - previous.coordinates[1]) * progress,
      ];
    }
  }

  return routePoints[routePoints.length - 1].coordinates;
}

export default function Map({ routePoints, currentTime, isInfoCardOpen }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const routeSourceRef = useRef<GeoJSONSource | null>(null);
  const waypointMarkersRef = useRef<Marker[]>([]);
  const positionMarkerRef = useRef<Marker | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const mapStateRef = useRef({ loaded: false, error: null as string | null });
  const mapStateListenersRef = useRef(new Set<() => void>());
  const subscribeToMapReady = useCallback((listener: () => void) => {
    mapStateListenersRef.current.add(listener);
    return () => mapStateListenersRef.current.delete(listener);
  }, []);
  const getMapReadySnapshot = useCallback(() => mapStateRef.current.loaded, []);
  const getMapErrorSnapshot = useCallback(() => mapStateRef.current.error, []);
  const mapLoaded = useSyncExternalStore(subscribeToMapReady, getMapReadySnapshot, () => false);
  const mapError = useSyncExternalStore(subscribeToMapReady, getMapErrorSnapshot, () => null);
  const mappedPoints = useMemo(
    () => routePoints.toSorted((left, right) => left.time - right.time),
    [routePoints],
  );
  const currentPositionRef = useRef<Coordinates | null>(null);
  const publishMapState = useCallback(() => {
    mapStateListenersRef.current.forEach((listener) => listener());
  }, []);
  const transitionExpanded = (expanded: boolean) => {
    if (expanded === isExpanded) return;
    setIsExpanded(expanded);
  };

  useEffect(() => {
    if (isInfoCardOpen) setIsExpanded(false);
  }, [isInfoCardOpen]);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [5.1214, 52.0907],
        zoom: 18,
        pitchWithRotate: false,
        attributionControl: false,
        dragPan: false,
        scrollZoom: false,
        boxZoom: false,
        doubleClickZoom: false,
        dragRotate: false,
        keyboard: false,
        touchZoomRotate: false,
        touchPitch: false,
      });
    } catch (error) {
      mapStateRef.current.error = error instanceof Error ? error.message : "Could not initialize the map.";
      publishMapState();
      return;
    }

    mapRef.current = map;
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.on("error", (event) => {
      mapStateRef.current.error = event.error.message || "Could not load map tiles.";
      publishMapState();
    });

    map.on("load", () => {
      map.getContainer()
        .querySelector<HTMLElement>(".maplibregl-compact-show .maplibregl-ctrl-attrib-button")
        ?.click();
      map.getStyle().layers.forEach((layer) => {
        if (layer.type === "symbol" && layer["source-layer"] === "poi") {
          map.setLayoutProperty(layer.id, "visibility", "none");
        }
      });
      map.addSource("route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      routeSourceRef.current = map.getSource("route") as GeoJSONSource;
      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        paint: {
          "line-color": "#f6f5f0",
          "line-width": 8,
          "line-opacity": 1,
        },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: {
          "line-color": "#26736a",
          "line-width": 4,
          "line-opacity": 1,
        },
      });
      mapStateRef.current.loaded = true;
      publishMapState();
    });

    return () => {
      resizeObserver.disconnect();
      waypointMarkersRef.current.forEach((marker) => marker.remove());
      positionMarkerRef.current?.remove();
      routeSourceRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [publishMapState]);

  useEffect(() => {
    currentPositionRef.current = getPositionAtTime(mappedPoints, currentTime);
  }, [mappedPoints, currentTime]);

  useEffect(() => {
    if (!mapLoaded) return;
    const map = mapRef.current;
    if (!map) return;

    const frame = requestAnimationFrame(() => {
      map.resize();
      map.dragPan.disable();
      map.scrollZoom.disable();
      map.boxZoom.disable();
      map.doubleClickZoom.disable();
      map.dragRotate.disable();
      map.keyboard.disable();
      map.touchZoomRotate.disable();
      map.touchPitch.disable();

      if (isExpanded) {
        map.setZoom(18);
        map.setBearing(MAP_BEARING);
        map.setPitch(MAP_PITCH);
        const position = currentPositionRef.current;
        if (position) map.jumpTo({ center: position });
      } else {
        map.setZoom(18);
        map.setBearing(MAP_BEARING);
        map.setPitch(MAP_PITCH);

        if (mappedPoints.length > 1) {
          const bounds = new maplibregl.LngLatBounds();
          mappedPoints.forEach((point) => bounds.extend(point.coordinates));
          map.fitBounds(bounds, { padding: 12, maxZoom: 18, bearing: MAP_BEARING, duration: 0 });
          map.setZoom(18);
        } else {
          map.setZoom(18);
          if (mappedPoints.length === 1) map.setCenter(mappedPoints[0].coordinates);
        }

        const position = currentPositionRef.current;
        if (position) map.jumpTo({ center: position });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [isExpanded, mapLoaded, mappedPoints]);

  useEffect(() => {
    if (!isExpanded || !mapLoaded) return;
    const map = mapRef.current;
    if (!map) return;

    const canvas = map.getCanvas();
    const originalTouchAction = canvas.style.touchAction;
    const originalCursor = canvas.style.cursor;
    let activePointerId: number | null = null;
    let previousX = 0;
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";

    const handlePointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      activePointerId = event.pointerId;
      previousX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
      event.preventDefault();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      const horizontalMovement = event.clientX - previousX;
      previousX = event.clientX;
      map.setBearing(map.getBearing() + horizontalMovement * 0.5);
      map.setPitch(MAP_PITCH);
    };

    const stopRotation = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      activePointerId = null;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", stopRotation);
    canvas.addEventListener("pointercancel", stopRotation);

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", stopRotation);
      canvas.removeEventListener("pointercancel", stopRotation);
      if (activePointerId !== null && canvas.hasPointerCapture(activePointerId)) {
        canvas.releasePointerCapture(activePointerId);
      }
      canvas.style.touchAction = originalTouchAction;
      canvas.style.cursor = originalCursor;
    };
  }, [isExpanded, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    const routeSource = routeSourceRef.current;
    if (!map || !routeSource || !mapLoaded) return;

    const points = mappedPoints;
    routeSource.setData({
      type: "FeatureCollection",
      features: points.length > 1
        ? [{
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: points.map((point) => point.coordinates),
            },
          }]
        : [],
    });

    waypointMarkersRef.current.forEach((marker) => marker.remove());
    waypointMarkersRef.current = points.map((point, index) => {
      const element = document.createElement("div");
      element.className = "size-3 border-2 border-white bg-[#dc4435] shadow-[0_0_0_1px_#244b45]";
      element.title = `Route point ${index + 1} (${point.time}s)`;
      element.setAttribute("aria-label", `Route point ${index + 1} at ${point.time} seconds`);
      return new maplibregl.Marker({ element })
        .setLngLat(point.coordinates)
        .addTo(map);
    });

    if (points.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      points.forEach((point) => bounds.extend(point.coordinates));
      map.fitBounds(bounds, { padding: 12, maxZoom: 18, bearing: MAP_BEARING, duration: 0 });
      map.setZoom(18);
    } else if (points.length === 1) {
      map.setCenter(points[0].coordinates);
      map.setZoom(18);
    }
  }, [mappedPoints, mapLoaded]);

  useEffect(() => {
    if (!mapLoaded) return;
    const map = mapRef.current;
    if (!map) return;
    const position = getPositionAtTime(mappedPoints, currentTime);
    if (position) {
      if (!positionMarkerRef.current) {
        const element = document.createElement("div");
        element.className = "size-5 border-2 border-white bg-[#dc4435] ring-2 ring-[#244b45]";
        element.setAttribute("aria-label", "Current video position");
        positionMarkerRef.current = new maplibregl.Marker({ element, anchor: "center" })
          .setLngLat(position)
          .addTo(map);
      } else {
        positionMarkerRef.current.setLngLat(position);
      }
      map.jumpTo({ center: position });
    } else {
      positionMarkerRef.current?.remove();
      positionMarkerRef.current = null;
    }
  }, [mappedPoints, currentTime, isExpanded, mapLoaded]);

  useEffect(() => {
    if (!isExpanded) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const panel = panelRef.current;
      if (panel && event.target instanceof Node && !panel.contains(event.target)) {
        setIsExpanded(false);
      }
    };

    document.addEventListener("click", handleOutsideClick, true);
    return () => document.removeEventListener("click", handleOutsideClick, true);
  }, [isExpanded]);

  return createPortal(
    <div
      ref={panelRef}
      className={isExpanded
        ? "fixed left-[5vw] top-[12.5vh] z-[70] h-[75vh] w-[90vw] overflow-hidden border-2 border-[#26736a] bg-[#f6f5f0] shadow-[8px_8px_0_rgba(20,48,44,0.35)] transition-[left,top,width,height] duration-300 ease-out"
        : "fixed left-4 top-[calc(100dvh-8rem)] z-20 size-28 cursor-pointer overflow-hidden border-2 border-[#26736a] bg-[#f6f5f0] shadow-[4px_4px_0_rgba(20,48,44,0.35)] transition-[left,top,width,height] duration-300 ease-out sm:left-8 sm:top-[calc(100dvh-12rem)] sm:size-44 lg:top-[calc(100dvh-14rem)] lg:size-52"}
      onKeyDown={(event) => {
        if (isExpanded && event.key === "Escape") {
          transitionExpanded(false);
        }
      }}
      onClick={(event) => {
        const attributionControl = event.target instanceof Element
          ? event.target.closest(".maplibregl-ctrl-attrib")
          : null;
        if (!isExpanded && event.detail < 2 && !attributionControl) transitionExpanded(true);
      }}
    >
      <div ref={containerRef} className="h-full w-full" />
      {!isExpanded && (
        <button
          type="button"
          className="absolute right-2 top-2 z-20 flex size-12 touch-manipulation items-center justify-center border-2 border-[#244b45] bg-white text-slate-950 shadow-[3px_3px_0_rgba(20,48,44,0.45)] transition-colors hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="Kaart vergroten"
          onClick={(event) => {
            event.stopPropagation();
            transitionExpanded(true);
          }}
        >
          <ExpandIcon className="size-7" aria-hidden="true" />
        </button>
      )}
      {isExpanded && (
        <>
          <p className="absolute right-4 top-4 z-20 border border-[#244b45]/30 bg-white/90 px-3 py-2 text-sm font-semibold text-[#18312d]">
            Sleep om de kaart te draaien
          </p>
          <button
            type="button"
            className="absolute bottom-4 left-4 z-20 flex min-h-14 touch-manipulation items-center justify-center gap-2 border-2 border-[#244b45] bg-white px-5 py-3 text-base font-bold text-[#18312d] shadow-[3px_3px_0_rgba(20,48,44,0.45)] transition-colors hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:bottom-6 sm:left-6"
            aria-label="Kaart sluiten"
            onClick={() => transitionExpanded(false)}
          >
            <XMarkIcon className="size-7" aria-hidden="true" />
            <span>Kaart sluiten</span>
          </button>
        </>
      )}
      {mappedPoints.length === 0 && (
        <p className="absolute bottom-3 left-3 z-10 max-w-56 border border-[#244b45]/30 bg-white px-3 py-2 text-xs text-[#18312d]">
          Voeg tijdgebonden coördinaten toe aan cordinates.json om de route te tonen.
        </p>
      )}
      {mapError && (
        <p className="absolute left-3 top-3 z-10 max-w-64 border border-[#dc4435]/40 bg-white px-3 py-2 text-xs text-[#a83027]" role="alert">
          Kaart niet beschikbaar: {mapError}
        </p>
      )}
    </div>,
    document.body,
  );
}

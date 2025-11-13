"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import mapboxgl from "mapbox-gl";

export type MapContainerHandle = {
  getMap: () => mapboxgl.Map | null;
};

const MapContainer = forwardRef<MapContainerHandle>((_, ref) => {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    getMap: () => mapRef.current,
  }));

  useEffect(() => {
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN as string;

    if (!mapboxgl.accessToken) {
      console.error("❌ NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN não encontrado.");
      return;
    }

    if (mapContainerRef.current && !mapRef.current) {
      mapRef.current = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: "mapbox://styles/mapbox/streets-v11",
        center: [-34.88, -8.05],
        zoom: 12,
      });

      mapRef.current.on("load", () => {
        console.log("✅ Mapa inicializado com sucesso!");
      });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-[80vh] rounded-lg border shadow-md"
    />
  );
});

MapContainer.displayName = "MapContainer";
export default MapContainer;

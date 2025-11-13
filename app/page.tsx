"use client";

import React, { useRef, useState } from "react";
import MapContainer, { MapContainerHandle } from "@/components/mapContainer";
import { getCoords, getRoute, verifyDangerRoute } from "@/app/utils/search-route";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function MapPage() {
    const mapRef = useRef<MapContainerHandle>(null);
    const [loading, setLoading] = useState(false);

    const handleSearchRoute = async () => {
        try {
            setLoading(true);
            const map = mapRef.current?.getMap();
            if (!map) throw new Error("Mapa ainda não foi carregado.");

            const fromCoords = await getCoords("Recife Antigo, Recife");
            const toCoords = await getCoords("Boa Viagem, Recife");

            const routeGeometry = await getRoute(fromCoords, toCoords);
            const danger = verifyDangerRoute(routeGeometry);

            if (map.getSource("route")) {
                (map.getSource("route") as any).setData({
                    type: "Feature",
                    geometry: routeGeometry,
                    properties: {},
                });
            } else {
                map.addSource("route", {
                    type: "geojson",
                    data: {
                        type: "Feature",
                        geometry: routeGeometry,
                        properties: {},
                    },
                });

                map.addLayer({
                    id: "route-line",
                    type: "line",
                    source: "route",
                    layout: { "line-join": "round", "line-cap": "round" },
                    paint: {
                        "line-color": danger ? "#ef4444" : "#2563eb",
                        "line-width": 5,
                    },
                });
            }

            if (danger) {
                toast.error("⚠️ Rota perigosa!", {
                    description: "Esta rota contém trechos próximos a zonas de risco.",
                });
            } else {
                toast.success("✅ Rota segura!", {
                    description: "Nenhum ponto de risco encontrado.",
                });
            }
        } catch (err: any) {
            toast.error("Erro ao buscar rota", {
                description: err.message,
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center w-full p-6 gap-4">
            <MapContainer ref={mapRef} />
            <Button onClick={handleSearchRoute} disabled={loading}>
                {loading ? "Calculando rota..." : "Buscar rota"}
            </Button>
        </div>
    );
}

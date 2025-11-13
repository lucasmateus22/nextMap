"use client";

import React, { useRef, useState } from "react";
import MapContainer, {MapContainerHandle} from "@/components/mapContainer";
import { getCoords, getRoute, verifyDangerRoute } from "@/app/utils/search-route";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

      toast({
        title: danger ? "⚠️ Rota perigosa!" : "✅ Rota segura!",
        description: danger
          ? "Esta rota contém trechos próximos a zonas de risco."
          : "Nenhum ponto de risco encontrado.",
        variant: danger ? "destructive" : "default",
      });
    } catch (err: any) {
      toast({
        title: "Erro ao buscar rota",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 items-center w-full p-6">
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-center">
            Mapa de Rotas (Recife)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <MapContainer ref={mapRef} />
          <div className="flex justify-center gap-3">
            <Button
              onClick={handleSearchRoute}
              disabled={loading}
              variant="default"
            >
              {loading ? "Calculando..." : "Buscar rota"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

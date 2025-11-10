"use client";

import React, { useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { getCoords, getRoute, verifyDangerRoute } from "@/app/utils/search-route";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const MAPBOX_ACCESS_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

export default function RouteChecker() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [map, setMap] = useState<mapboxgl.Map | null>(null);

  async function handleCheckRoute() {
    try {
      setLoading(true);
      setMessage("");

      const [fromCoords, toCoords] = await Promise.all([
        getCoords(from),
        getCoords(to),
      ]);

      const routeGeometry = await getRoute(fromCoords, toCoords);
      const danger = verifyDangerRoute(routeGeometry);

      if (!map) {
        const newMap = new mapboxgl.Map({
          container: "map-container",
          style: "mapbox://styles/mapbox/streets-v11",
          center: fromCoords,
          zoom: 12,
        });

        newMap.on("load", () => {
          newMap.addSource("route", {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: routeGeometry,
            },
          });

          newMap.addLayer({
            id: "route-line",
            type: "line",
            source: "route",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": danger ? "#ef4444" : "#2563eb", // vermelho ou azul
              "line-width": 5,
            },
          });
        });

        setMap(newMap);
      } else {
        const source = map.getSource("route") as mapboxgl.GeoJSONSource;
        if (source)
          source.setData({
            type: "Feature",
            geometry: routeGeometry,
            properties: {},
          });
      }

      setMessage(
        danger ? "⚠️ Rota contém pontos de risco!" : "✅ Rota segura!"
      );
    } catch (err: any) {
      setMessage(err.message || "Erro ao calcular rota.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-xl w-full mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-center">
          Verificador de Rota
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="from">Endereço de origem</Label>
          <Input
            id="from"
            placeholder="Digite o endereço de origem"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="to">Endereço de destino</Label>
          <Input
            id="to"
            placeholder="Digite o endereço de destino"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>

        <Button onClick={handleCheckRoute} disabled={loading} className="mt-2">
          {loading ? "Calculando rota..." : "Verificar rota"}
        </Button>

        {message && (
          <p
            className={`text-sm font-medium mt-2 text-center ${
              message.includes("⚠️") ? "text-red-600" : "text-green-600"
            }`}
          >
            {message}
          </p>
        )}

        <div
          id="map-container"
          className="w-full h-[400px] rounded-md border mt-4"
        />
      </CardContent>
    </Card>
  );
}

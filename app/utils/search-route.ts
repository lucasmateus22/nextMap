// --- CONFIGURAÇÕES ---
const MAPBOX_ACCESS_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const DANGER_LATITUDE = -8.08;
const LATITUDE_TOLERANCE = 0.005;

// --- TIPOS ---
export type UserCoords = [number, number]; // [Longitude, Latitude]
export type GeoJsonGeometry = any;

// --- FUNÇÕES ---

export async function getCoords(address: string): Promise<UserCoords> {
  const resp = await fetch(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      address
    )}.json?access_token=${MAPBOX_ACCESS_TOKEN}`
  );
  const data = await resp.json();
  if (!data.features || data.features.length === 0) {
    throw new Error("Endereço não encontrado.");
  }
  return data.features[0].center as UserCoords;
}

export async function getRoute(from: UserCoords, to: UserCoords): Promise<GeoJsonGeometry> {
  const resp = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving/${from[0]},${from[1]};${to[0]},${to[1]}?geometries=geojson&access_token=${MAPBOX_ACCESS_TOKEN}`
  );
  const data = await resp.json();
  if (!data.routes || data.routes.length === 0) {
    throw new Error("Rota não encontrada.");
  }
  return data.routes[0].geometry;
}

export function getUserLocation(): Promise<UserCoords> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      return reject(new Error("Geolocation não é suportada."));
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude } = position.coords;
        resolve([longitude, latitude] as UserCoords);
      },
      (error: GeolocationPositionError) => {
        let msg: string;
        switch (error.code) {
          case 1:
            msg = "Permissão negada (ative a localização).";
            break;
          case 3:
            msg = "Tempo limite excedido (Timeout).";
            break;
          default:
            msg = `Falha (${error.code}).`;
        }
        reject(new Error(msg));
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  });
}

export function verifyDangerRoute(routeGeometry: GeoJsonGeometry): boolean {
  const coordinates = routeGeometry.coordinates;
  let isRouteDangerous = false;

  for (const coord of coordinates) {
    const lat = coord[1];
    if (Math.abs(lat - DANGER_LATITUDE) < LATITUDE_TOLERANCE) {
      isRouteDangerous = true;
      break;
    }
  }

  if (isRouteDangerous) {
    console.warn("⚠️ ALERTA: Rota contém pontos de risco.");
  } else {
    console.log("✅ Nenhum ponto de risco encontrado.");
  }

  return isRouteDangerous;
}

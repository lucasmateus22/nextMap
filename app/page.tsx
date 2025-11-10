'use client';

import FloatingActions from '@/components/floating-actions';
import { getCoords, getRoute, verifyDangerRoute } from "@/app/utils/search-route";
import React, { useRef, useEffect, useState, useCallback } from 'react';
type Map = any;
type Marker = any;
type LngLatLike = [number, number];
type MapboxGl = any; // Representa o objeto global mapboxgl

const MAPBOX_ACCESS_TOKEN: unknown = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

const COLOR_MAP: string = "mapbox://styles/mapbox/outdoors-v11";
const RECIFE: [number, number] = [-34.8849312, -8.0572238];
type UserCoords = [number, number]; 
const MapboxMap: React.FC = () => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<Map | null>(null);
    const userLocationMarkerRef = useRef<Marker | null>(null);

    const [isMapLoaded, setIsMapLoaded] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    /**
     * @returns Promise<UserCoords> [longitude, latitude]
     */
    const getUserLocation = useCallback((): Promise<UserCoords> => {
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
    }, []);

    const centerMapOnUserFallBack = useCallback(async () => {
        const map = mapRef.current;
        const mapboxgl: MapboxGl = (window as any).mapboxgl;
        if (!map || !mapboxgl) return;
        setErrorMessage(null); // Limpa o erro anterior

        try {
            const userCoords: UserCoords = await getUserLocation();

            map.flyTo({
                center: userCoords as LngLatLike,
                zoom: 14,
                duration: 2000,
            });

            if (userLocationMarkerRef.current) {
                userLocationMarkerRef.current.remove();
            }

            userLocationMarkerRef.current = new mapboxgl.Marker({ color: '#10B981' })
                .setLngLat(userCoords as LngLatLike)
                .setPopup(new mapboxgl.Popup().setHTML("<h4>Sua Localização Atual</h4>"))
                .addTo(map);

            console.log("Mapa centrado na localização do usuário.");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Erro desconhecido.";
            console.warn(`[GEOLOC] Falha ao centralizar: ${message}`);
            setErrorMessage(`Falha na localização: ${message}`);
        }
    }, [getUserLocation]);

    useEffect(() => {
        const mapboxgl: MapboxGl = (window as any).mapboxgl;

        if (typeof mapboxgl === 'undefined') {
            console.log("Injetando Mapbox GL JS e CSS...");
            const mapboxScript = document.createElement('script');
            mapboxScript.src = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js';
            document.head.appendChild(mapboxScript);

            const mapboxCss = document.createElement('link');
            mapboxCss.href = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css';
            mapboxCss.rel = 'stylesheet';
            document.head.appendChild(mapboxCss);
        }

        const initializeMap = () => {
            const mapboxgl: MapboxGl = (window as any).mapboxgl;

            if (mapRef.current || !mapContainerRef.current) return;

            if (mapboxgl && typeof mapboxgl.Map === 'function') {
                mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

                const map = new mapboxgl.Map({
                    container: mapContainerRef.current,
                    style: COLOR_MAP,
                    center: RECIFE as LngLatLike,
                    zoom: 10,
                    projection: 'mercator',
                });

                mapRef.current = map;

                map.on('load', () => {
                    setIsMapLoaded(true);
                    centerMapOnUserFallBack();
                });
            } else {
                setTimeout(initializeMap, 200);
            }
        };

        initializeMap();

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [centerMapOnUserFallBack]); // Dependências do efeitos

    const searchRouteModal = () => {
        
    }

    const destinationUser = useRef<HTMLAnchorElement>(null);

    const handleSearchRoute = async () => {
        const from = mapRef.current;
        const to = destinationUser;
        const fromCoords = await getCoords(from);
        const toCoords = await getCoords(to);
        const route = await getRoute(fromCoords, toCoords);
        console.log("Rota obtida:", route);
    };

    const handleGetCurrentCoords = async () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
                console.log("Localização atual:", pos.coords.latitude, pos.coords.longitude);
            });
        }
    };

    const handleCheckDangerRoutes = async () => {
        const routeGeometry = await getRoute([-34.9, -8.05], [-34.85, -8.02]);
        const danger = verifyDangerRoute(routeGeometry);
        console.log("Rota perigosa?", danger);
    };

    return (
        <div className="flex flex-col h-[100%] p-4 font-inter">

            {/* Mensagem de Erro */}
            {errorMessage && (
                <div role="alert" className="absolute z-1 right-10 top-[10vh] bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 shadow-md transition duration-300">
                    <p className="font-bold">Erro de Geolocalização</p>
                    <p className="text-sm">{errorMessage}</p>
                </div>
            )}

            <div
                ref={mapContainerRef}
                id="map"
                className="flex-grow w-full rounded-xl shadow-2xl overflow-hidden border border-gray-200 relative"
                style={{ minHeight: '400px' }}
            >
                {!isMapLoaded && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100/70 z-10 rounded-xl transition-opacity duration-500">
                        <svg className="animate-spin h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className='text-indigo-600 font-medium mt-3'>Carregando Mapa...</span>
                    </div>
                )}
                <FloatingActions
                    onSearchRoute={searchRouteModal}//handleSearchRoute para a busca, aqui deverá abrir o modal de intermédio
                    onGetCurrentCoords={handleGetCurrentCoords}
                    onCheckDangerRoutes={handleCheckDangerRoutes}
                />
            </div>

            <style jsx global>{`
                /* Font Inter */
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
                body {
                    font-family: 'Inter', sans-serif;
                }
                .mapboxgl-map {
                    width: 100%;
                    height: 100%;
                }
                .mapboxgl-marker {
                    cursor: pointer;
                }
            `}</style>
        </div>
    );
};

export default MapboxMap;

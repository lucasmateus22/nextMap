'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
// IMPORTANTE: A linha de importação abaixo foi removida para contornar o erro de compilação 
// no ambiente simulado, pois o "mapbox-gl" não pode ser resolvido como um módulo.
// Em seu projeto Next.js real, mantenha: import mapboxgl, { Map, Marker, LngLatLike } from 'mapbox-gl';

// Tipos genéricos para Mapbox, assumindo que serão fornecidos pelo script injetado globalmente
type Map = any; 
type Marker = any;
type LngLatLike = [number, number]; 
type MapboxGl = any; // Representa o objeto global mapboxgl

// --- CONFIGURAÇÃO INLINE PARA COMPILAÇÃO NO AMBIENTE SIMULADO ---
// Em um projeto Next.js real, você manteria o arquivo 'config.ts' separado.

// CORREÇÃO: O token será lido da variável de ambiente NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN 
// no seu projeto Next.js real. Mantemos o token de exemplo como fallback para o ambiente Canvas.
const MAPBOX_ACCESS_TOKEN: unknown = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

const COLOR_MAP: string = "mapbox://styles/mapbox/outdoors-v11";
const RECIFE: [number, number] = [-34.8849312, -8.0572238];
// ------------------------------------------------------------------

// Tipos para as coordenadas do usuário
type UserCoords = [number, number]; // [Longitude, Latitude]

// REMOVIDO: A atribuição de token fora do componente não é necessária e pode ser feita dentro do useEffect para maior controle.

// Componente React que irá renderizar e gerenciar o mapa
const MapboxMap: React.FC = () => {
    // Referência para o container DOM do mapa
    const mapContainerRef = useRef<HTMLDivElement>(null);
    // Referência para a instância do objeto Mapbox Map
    const mapRef = useRef<Map | null>(null);
    // Referência para o marcador de localização do usuário
    const userLocationMarkerRef = useRef<Marker | null>(null);

    // Estado para controle de carregamento, útil para mostrar loaders
    const [isMapLoaded, setIsMapLoaded] = useState<boolean>(false);
    // Estado para armazenar mensagens de erro (ex: falha na geolocalização)
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    /**
     * Tenta obter a localização do usuário usando Geolocation API.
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
                    // Resolve com [longitude, latitude], que é o formato LngLatLike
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

    /**
     * Centraliza o mapa na localização do usuário ou exibe um aviso se falhar.
     * Deve ser chamado apenas após o mapa ser carregado.
     */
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

            // Remove o marcador antigo, se houver
            if (userLocationMarkerRef.current) {
                userLocationMarkerRef.current.remove();
            }

            // Cria e adiciona o novo marcador (usando mapboxgl.Marker)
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

    // Efeito para Inicialização e Limpeza do Mapa (ComponentDidMount/WillUnmount)
    useEffect(() => {
        // --- INJEÇÃO DE DEPENDÊNCIAS (APENAS PARA ESTE AMBIENTE SIMULADO) ---
        // Iremos usar a versão mais recente do Mapbox GL JS 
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
            
            // Verifica se o objeto global Mapboxgl está carregado
            if (mapboxgl && typeof mapboxgl.Map === 'function') {
                // 1. Definição obrigatória do Token na variável da API
                mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

                // 2. Cria o objeto map
                const map = new mapboxgl.Map({
                    container: mapContainerRef.current,
                    style: COLOR_MAP,
                    center: RECIFE as LngLatLike, 
                    zoom: 10,
                    projection: 'mercator',
                });

                mapRef.current = map;

                // 3. Adiciona listeners após o carregamento
                map.on('load', () => {
                    setIsMapLoaded(true);
                    centerMapOnUserFallBack();
                });
            } else {
                // Tenta novamente após um pequeno atraso, esperando o script carregar
                setTimeout(initializeMap, 200);
            }
        };

        // Chama a inicialização
        initializeMap();

        // Efeito de Limpeza: Remove a instância do mapa para evitar vazamento de memória
        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [centerMapOnUserFallBack]); // Dependências do efeito

    return (
        <div className="flex flex-col h-[100%] p-4 bg-gray-50 font-inter">
           
            {/* Mensagem de Erro */}
            {errorMessage && (
                 <div role="alert" className="absolute z-1 right-10 top-40 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 shadow-md transition duration-300">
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
            </div>
            
            {/* Estilos Globais e Mapbox CSS (Inclusão manual para o ambiente) */}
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

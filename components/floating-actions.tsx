"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MapPin, Route, ShieldAlert } from "lucide-react";

type FloatingActionsProps = {
  onSearchRoute: () => void | Promise<void>;
  onGetCurrentCoords: () => void | Promise<void>;
  onCheckDangerRoutes: () => void | Promise<void>;
  disabled?: boolean;
};

export default function FloatingActions({
  onSearchRoute,
  onGetCurrentCoords,
  onCheckDangerRoutes,
  disabled = false,
}: FloatingActionsProps) {
  return (
    <TooltipProvider>
      <div className="fixed right-6 bottom-6 flex flex-col items-center gap-4 z-50">
        {/* Botão: Buscar Rota */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="secondary"
              disabled={disabled}
              className="rounded-full shadow-lg hover:scale-110 transition-transform bg-blue-600 hover:bg-blue-700 text-white"
              onClick={onSearchRoute}
              aria-label="Buscar rota"
            >
              <Route className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>Buscar rota</p>
          </TooltipContent>
        </Tooltip>

        {/* Botão: Coordenadas atuais */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="secondary"
              disabled={disabled}
              className="rounded-full shadow-lg hover:scale-110 transition-transform bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={onGetCurrentCoords}
              aria-label="Coordenadas atuais"
            >
              <MapPin className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>Coordenadas atuais</p>
          </TooltipContent>
        </Tooltip>

        {/* Botão: Verificar rota perigosa */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="secondary"
              disabled={disabled}
              className="rounded-full shadow-lg hover:scale-110 transition-transform bg-red-600 hover:bg-red-700 text-white"
              onClick={onCheckDangerRoutes}
              aria-label="Verificar rota perigosa"
            >
              <ShieldAlert className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>Verificar rota perigosa</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}

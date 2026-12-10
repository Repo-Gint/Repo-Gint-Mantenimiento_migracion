<?php

namespace App\Console\Commands;

use App\Services\Admin\Ordenes\OrdenesFlujoService;
use Illuminate\Console\Command;

class ProcesarConfirmacionesOrdenes extends Command
{
    protected $signature   = 'ordenes:procesar-confirmaciones';
    protected $description = 'Envía recordatorios a las 12h y 21h y finaliza automáticamente órdenes sin respuesta a las 24h';

    public function handle(OrdenesFlujoService $flujoService): int
    {
        $flujoService->procesarRecordatoriosYCierreAutomatico();
        $this->info('Proceso de recordatorios y cierre automático ejecutado correctamente.');
        return self::SUCCESS;
    }
}
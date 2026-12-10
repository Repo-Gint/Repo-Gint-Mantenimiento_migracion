<?php

namespace App\Services\Admin\Ordenes;

use App\Repositories\Admin\Ordenes\OrdenesArchivosRepository;
use App\Repositories\Admin\Ordenes\OrdenesChatRepository;
use App\Repositories\Admin\Ordenes\OrdenesFlujoRepository;
use App\Repositories\Admin\Ordenes\OrdenesRepository;
use Barryvdh\DomPDF\Facade\Pdf;
use Exception;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class OrdenesDocumentoService
{
    protected OrdenesArchivosRepository  $archivosRepository;
    protected OrdenesRepository          $ordenesRepository;
    protected OrdenesFlujoRepository     $flujoRepository;
    protected OrdenesChatRepository      $chatRepository;
    protected OrdenesNotificacionService $notificacionService;

    public function __construct(
        OrdenesArchivosRepository  $archivosRepository,
        OrdenesRepository          $ordenesRepository,
        OrdenesFlujoRepository     $flujoRepository,
        OrdenesChatRepository      $chatRepository,
        OrdenesNotificacionService $notificacionService
    ) {
        $this->archivosRepository  = $archivosRepository;
        $this->ordenesRepository   = $ordenesRepository;
        $this->flujoRepository     = $flujoRepository;
        $this->chatRepository      = $chatRepository;
        $this->notificacionService = $notificacionService;
    }

    public function guardarArchivosEnDisco(array|UploadedFile|null $files, string $carpeta): array
    {
        if (!$files) {
            return [];
        }

        $rutas         = [];
        $listaArchivos = is_array($files) ? $files : [$files];

        foreach ($listaArchivos as $file) {
            $filename = time() . '_' . $file->getClientOriginalName();
            $rutas[]  = $file->storeAs($carpeta, $filename, 'public');
        }

        return $rutas;
    }

    public function eliminarEvidenciaOrden(int $id)
    {
        $this->archivosRepository->eliminarEvidenciaOrden($id);

        return response()->json([
            'mensaje' => 'Evidencia eliminada correctamente'
        ]);
    }

    public function generarPdfOrden(int $pkOrden): ?array
    {
        $usuariosAsignados = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($pkOrden);
        $solucion          = $this->flujoRepository->obtenerDetalleSolucionOrden($pkOrden);

        $datosPdf = $this->archivosRepository->obtenerDatosPdfOrden(
            $pkOrden,
            $this->notificacionService->getBackendUrl(),
            $usuariosAsignados,
            $solucion
        );

        if (!$datosPdf) {
            return null;
        }

        $brandImage = file_exists(public_path('images/brand_logo.png'))
            ? public_path('images/brand_logo.png')
            : null;

        $pdf = Pdf::loadView('pdf.orden.orden', [
            'orden'             => $datosPdf['orden'],
            'usuariosAsignados' => $datosPdf['usuariosAsignados'],
            'evidencias'        => $datosPdf['evidencias'],
            'resoluciones'      => $datosPdf['resoluciones'],
            'solucion'          => $datosPdf['solucion'],
            'brandImage'        => $brandImage
        ]);

        $pdf->setPaper('letter', 'portrait');

        return [
            'pdf'   => $pdf,
            'folio' => $datosPdf['orden']->folio
        ];
    }

    public function insertarPdfEnChat(int $idOrder, int $idUser = 1): array
    {
        $publicUrl = DB::transaction(function () use ($idOrder, $idUser) {
            $datosPdf = $this->generarPdfOrden($idOrder);

            if (!$datosPdf) {
                throw new Exception('No se pudo generar el PDF de la orden.');
            }

            $pdf      = $datosPdf['pdf'];
            $folio    = $datosPdf['folio'];
            $fileName = 'Reporte_' . $folio . '_' . time() . '.pdf';
            $path     = 'ordenes_pdfs/' . $fileName;

            Storage::disk('public')->put($path, $pdf->output());

            $url       = $this->notificacionService->getBackendUrl() . '/storage/' . $path;
            $ordenInfo = $this->chatRepository->obtenerCorreoYFolioOrden($idOrder);

            $this->chatRepository->registrarMensajeOrden([
                'id_order'        => $idOrder,
                'id_users'        => $idUser,
                'busines_mail'    => $ordenInfo->user_business_mail ?? $this->notificacionService->getMailFromAddress(),
                'subject'         => 'Reporte de Orden Finalizada',
                'content'         => 'Se ha generado el reporte final de la orden. Puedes descargarlo en el siguiente enlace: ' . $url,
                'id_status_order' => 5,
                'es_admin'        => true
            ]);

            return $url;
        });

        return [
            'title'   => 'PDF Enviado',
            'mensaje' => 'El PDF se ha insertado en el chat correctamente.',
            'url'     => $publicUrl
        ];
    }
}
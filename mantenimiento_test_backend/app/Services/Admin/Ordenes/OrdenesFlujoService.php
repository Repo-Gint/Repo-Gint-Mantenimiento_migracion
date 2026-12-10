<?php

namespace App\Services\Admin\Ordenes;

use App\Mail\OrderMessageMail;
use App\Mail\OrderStatusMail;
use App\Repositories\Admin\Ordenes\OrdenesArchivosRepository;
use App\Repositories\Admin\Ordenes\OrdenesChatRepository;
use App\Repositories\Admin\Ordenes\OrdenesFlujoRepository;
use App\Repositories\Admin\Ordenes\OrdenesRepository;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class OrdenesFlujoService
{
    protected OrdenesFlujoRepository     $flujoRepository;
    protected OrdenesRepository          $ordenesRepository;
    protected OrdenesChatRepository      $chatRepository;
    protected OrdenesArchivosRepository  $archivosRepository;
    protected OrdenesNotificacionService $notificacionService;
    protected OrdenesDocumentoService    $documentoService;

    public function __construct(
        OrdenesFlujoRepository     $flujoRepository,
        OrdenesRepository          $ordenesRepository,
        OrdenesChatRepository      $chatRepository,
        OrdenesArchivosRepository  $archivosRepository,
        OrdenesNotificacionService $notificacionService,
        OrdenesDocumentoService    $documentoService
    ) {
        $this->flujoRepository     = $flujoRepository;
        $this->ordenesRepository   = $ordenesRepository;
        $this->chatRepository      = $chatRepository;
        $this->archivosRepository  = $archivosRepository;
        $this->notificacionService = $notificacionService;
        $this->documentoService    = $documentoService;
    }

    public function cancelarOrden(int $idOrder)
    {
        $ordenes = $this->flujoRepository->cancelarOrden($idOrder);

        return response()->json([
            'ordenes' => $ordenes,
            'mensaje' => 'Se ha cancelado la orden con éxito'
        ], 200);
    }

    public function obtenerStatusOrdenes()
    {
        $ordenes = $this->flujoRepository->obtenerStatusOrdenes();

        return response()->json([
            'ordenes' => $ordenes,
            'mensaje' => 'Se obtuvo la información de ordenes'
        ]);
    }

    public function finalizarORechazarOrden(array $data, array|UploadedFile|null $files = null)
    {
        $id_order        = $data['id_order'] ?? $data['pkOrden'] ?? null;
        $id_status_order = $data['id_status_order'] ?? $data['idStatusOrder'] ?? $data['id_status'] ?? null;

        if (!$id_order || !$id_status_order) {
            return response()->json([
                'title'   => 'Parámetros incompletos',
                'mensaje' => 'Se requiere el ID de la orden y el nuevo estatus.'
            ], 400);
        }

        $id_order        = (int)$id_order;
        $id_status_order = (int)$id_status_order;
        $comentario      = trim((string)($data['comentario'] ?? $data['motivo'] ?? ''));
        $tecnicosIds     = $data['idUsuario'] ?? $data['tecnicos_ids'] ?? null;

        if ($id_status_order === 6 && is_string($tecnicosIds)) {
            $decoded     = json_decode($tecnicosIds, true);
            $tecnicosIds = is_array($decoded) ? $decoded : array_filter(explode(',', $tecnicosIds));
        }

        DB::transaction(function () use ($data, $files, $id_order, $id_status_order, $comentario, $tecnicosIds) {
            if ($id_status_order === 6 && is_array($tecnicosIds) && !empty($tecnicosIds)) {
                $this->ordenesRepository->depurarAsignacionesOrden($id_order);
                foreach ($tecnicosIds as $idTec) {
                    $this->ordenesRepository->asignarOrden([
                        'id_order' => $id_order,
                        'id_users' => (int)$idTec
                    ]);
                }
            }

            $this->flujoRepository->cambiarStatusOrder($id_order, $id_status_order);

            $ordenInfo         = $this->chatRepository->obtenerCorreoYFolioOrden($id_order);
            $statusModel       = $this->flujoRepository->obtenerStatusPorId($id_status_order);
            $correoDestino     = $ordenInfo->user_business_mail ?? null;
            $folio             = $ordenInfo->folio ?? ('ORD-' . $id_order);
            $solutionData      = null;
            $pdfContentAlVuelo = null;
            $tecnicosAsignados = [];

            if ($id_status_order === 5) {
                $businessMail = $data['business_mail'] ?? $data['busines_mail'] ?? $correoDestino;

                $payloadSolucion = [
                    'id_order'        => $id_order,
                    'id_status_order' => $id_status_order,
                    'id_users'        => $data['id_users'] ?? $data['id_users_auth'] ?? 1,
                    'business_mail'   => $businessMail,
                    'id_coin'         => $data['id_coin'] ?? $data['id_coins'] ?? 1,
                    'order_cost'      => $data['order_cost'] ?? 0,
                    'resolution'      => $data['resolution'] ?? $data['solucion'] ?? 'Sin resolución registrada',
                    'spare_parts'     => $data['spare_parts'] ?? 'N/A',
                    'materials'       => $data['materials'] ?? 'N/A',
                ];

                $this->flujoRepository->registrarSolucionOrden($payloadSolucion);

                $rutasResolucion = $this->documentoService->guardarArchivosEnDisco($files, 'resolution');
                if (!empty($rutasResolucion)) {
                    $this->archivosRepository->registrarImagenesResolucion($id_order, $rutasResolucion);
                }

                $solutionData    = $this->flujoRepository->obtenerDetalleSolucionOrden($id_order);
                $quiereEnviarPdf = isset($data['enviar_pdf']) ? filter_var($data['enviar_pdf'], FILTER_VALIDATE_BOOLEAN) : false;

                if ($quiereEnviarPdf) {
                    $datosPdf = $this->documentoService->generarPdfOrden($id_order);
                    if ($datosPdf) {
                        $pdfContentAlVuelo = $datosPdf['pdf']->output();
                    }
                }

                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Orden Finalizada - Solución Registrada',
                    "La orden {$folio} ha sido Finalizada. Resolución: {$payloadSolucion['resolution']}",
                    $id_status_order,
                    $correoDestino,
                    (int)($data['id_users'] ?? 1)
                );
            } elseif ($id_status_order === 3) {
                $textoChat = $comentario !== ''
                    ? "La orden {$folio} pasó a estatus En proceso. Comentario técnico: {$comentario}"
                    : "La orden {$folio} pasó a estatus En proceso.";

                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Orden En Proceso',
                    $textoChat,
                    $id_status_order,
                    $correoDestino,
                    (int)($data['id_users'] ?? 1)
                );
            } elseif ($id_status_order === 4) {
                $textoChat = "La orden {$folio} ha sido Cancelada. Motivo: {$comentario}";

                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Orden Cancelada',
                    $textoChat,
                    $id_status_order,
                    $correoDestino,
                    (int)($data['id_users'] ?? 1)
                );
            } elseif ($id_status_order === 6) {
                $tecnicosAsignados = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($id_order)->toArray();
                $listaNombres      = implode(', ', $tecnicosAsignados);
                $textoChat         = "La orden {$folio} fue Reasignada a: {$listaNombres}. Motivo: {$comentario}";

                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Orden Reasignada',
                    $textoChat,
                    $id_status_order,
                    $correoDestino,
                    (int)($data['id_users'] ?? 1)
                );
            }

            if (!empty($correoDestino) && $ordenInfo) {
                $extras = [];

                if ($comentario !== '') {
                    $extras['comment'] = $comentario;
                }

                if ($id_status_order === 6 && !empty($tecnicosAsignados)) {
                    $extras['technicians'] = $tecnicosAsignados;
                }

                if ($id_status_order === 5) {
                    $baseUrl                = $this->notificacionService->getBackendUrl() . '/api/ordenes/calificar-solucion';
                    $extras['solution']     = $solutionData;
                    $extras['url_aceptar']  = "{$baseUrl}?id_order={$id_order}&respuesta=aceptado";
                    $extras['url_rechazar'] = "{$baseUrl}?id_order={$id_order}&respuesta=rechazado";
                }

                $correoData = $this->notificacionService->construirDatosNotificacionEstatus(
                    $id_order,
                    $ordenInfo,
                    $statusModel,
                    $id_status_order,
                    $extras
                );

                $this->notificacionService->enviarCorreoConCopias(
                    $correoDestino,
                    new OrderStatusMail($correoData, $pdfContentAlVuelo),
                    $ordenInfo->id_users ?? null,
                    true
                );
            }
        });

        return response()->json([
            'title'   => 'Operación exitosa',
            'mensaje' => 'El estatus se actualizó, se registró en la bitácora del chat y se notificó por correo.'
        ]);
    }

    public function calificarSolucionOrden(int $id_order, string $respuesta)
    {
        $ordenInfo           = $this->chatRepository->obtenerCorreoYFolioOrden($id_order);
        $correoMantenimiento = $this->notificacionService->getMailFromAddress();
        $idJefeArea          = $ordenInfo->id_users ?? null;
        $folio               = $ordenInfo->folio ?? ('ORD-' . $id_order);
        $ultimaSolucion      = $this->flujoRepository->obtenerUltimaSolucionOrden($id_order);

        if ($ultimaSolucion) {
            $fechaSolucion = \Carbon\Carbon::parse($ultimaSolucion->created_at);

            if ($this->flujoRepository->yaExisteRespuestaEvaluacion($id_order, $ultimaSolucion->created_at)) {
                return view('ordenes.mensajes-respuesta', [
                    'titulo'  => 'Respuesta ya registrada',
                    'mensaje' => 'Esta orden (' . $folio . ') ya cuenta con una confirmación registrada anteriormente. No es necesario realizar otra acción.',
                    'tipo'    => 'info'
                ]);
            }

            if ($fechaSolucion->diffInHours(now()) >= 24) {
                return view('ordenes.mensajes-respuesta', [
                    'titulo'  => 'Enlace expirado',
                    'mensaje' => 'El plazo de 24 horas para evaluar la orden ' . $folio . ' ha concluido y la orden quedó cerrada como Finalizada.',
                    'tipo'    => 'info'
                ]);
            }
        }

        if ($respuesta === 'aceptado') {
            DB::transaction(function () use ($id_order, $ordenInfo, $folio) {
                $this->flujoRepository->cambiarStatusOrder($id_order, 5);

                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Solución Aceptada - Finalizado',
                    "El usuario " . ($ordenInfo->employee_name ?? 'Solicitante') . " ha ACEPTADO la solución de la orden {$folio}. La orden quedó concluida en estatus Finalizado.",
                    5,
                    $ordenInfo->user_business_mail ?? null
                );
            });

            $detallesExito = [
                'folio'     => $folio,
                'content'   => 'El usuario ' . ($ordenInfo->employee_name ?? '') . ' ha ACEPTADO la solución de la orden ' . $folio . '. La orden ha quedado concluida en estatus Finalizado.',
                'remitente' => $ordenInfo->employee_name ?? 'Cliente',
                'url'       => $this->notificacionService->getFrontendUrl() . '/admin/ordenes/detalle/' . $id_order
            ];
            $this->notificacionService->enviarCorreoConCopias($correoMantenimiento, new OrderMessageMail($detallesExito), $idJefeArea, true);

            return view('ordenes.mensajes-respuesta', [
                'titulo'  => '¡Muchas gracias!',
                'mensaje' => 'Agradecemos su confirmación. La orden ' . $folio . ' ha quedado concluida satisfactoriamente.',
                'tipo'    => 'success'
            ]);
        }

        // Si el usuario rechaza la solución -> Estatus 7 (Rechazado)
        DB::transaction(function () use ($id_order, $ordenInfo, $folio) {
            $this->flujoRepository->cambiarStatusOrder($id_order, 7);

            $this->notificacionService->registrarBitacoraSistemaEnChat(
                $id_order,
                'Solución Rechazada por el Usuario',
                "El usuario " . ($ordenInfo->employee_name ?? 'Solicitante') . " ha RECHAZADO la solución de la orden {$folio}. La orden pasó a estatus Rechazado para ser atendida nuevamente.",
                7,
                $ordenInfo->user_business_mail ?? null
            );
        });

        $detallesAlerta = [
            'folio'     => $folio,
            'content'   => 'El usuario ' . ($ordenInfo->employee_name ?? '') . ' ha RECHAZADO la solución aplicada en la orden ' . $folio . '. La orden cambió a estatus Rechazado y requiere nueva atención.',
            'remitente' => $ordenInfo->employee_name ?? 'Cliente',
            'url'       => $this->notificacionService->getFrontendUrl() . '/admin/ordenes/detalle/' . $id_order
        ];
        $this->notificacionService->enviarCorreoConCopias($correoMantenimiento, new OrderMessageMail($detallesAlerta), $idJefeArea, true);

        return view('ordenes.mensajes-respuesta', [
            'titulo'  => 'Orden marcada como Rechazada',
            'mensaje' => 'La orden ' . $folio . ' ha cambiado a estatus Rechazado y se notificó al departamento de mantenimiento para su revisión.',
            'tipo'    => 'warning'
        ]);
    }

    public function procesarRecordatoriosYCierreAutomatico(): void
    {
        $pendientes = $this->flujoRepository->obtenerOrdenesPendientesConfirmacion();

        foreach ($pendientes as $item) {
            $idOrder       = (int) $item->id_order;
            $fechaSolucion = \Carbon\Carbon::parse($item->fecha_solucion);

            if ($this->flujoRepository->yaExisteRespuestaEvaluacion($idOrder, $item->fecha_solucion)) {
                continue;
            }

            $horasTranscurridas = $fechaSolucion->diffInHours(now());
            $ordenInfo          = $this->chatRepository->obtenerCorreoYFolioOrden($idOrder);

            if (!$ordenInfo || empty($ordenInfo->user_business_mail)) {
                continue;
            }

            $folio       = $ordenInfo->folio ?? ('ORD-' . $idOrder);
            $correoUser  = $ordenInfo->user_business_mail;
            $idJefeArea  = $ordenInfo->id_users ?? null;
            $baseUrl     = $this->notificacionService->getBackendUrl() . '/api/ordenes/calificar-solucion';
            $urlAceptar  = "{$baseUrl}?id_order={$idOrder}&respuesta=aceptado";
            $urlRechazar = "{$baseUrl}?id_order={$idOrder}&respuesta=rechazado";

            // 1. Cierre automático al cumplir 24 horas sin respuesta
            if ($horasTranscurridas >= 24) {
                DB::transaction(function () use ($idOrder, $folio, $correoUser) {
                    $this->flujoRepository->cambiarStatusOrder($idOrder, 5);
                    $this->notificacionService->registrarBitacoraSistemaEnChat(
                        $idOrder,
                        'Orden Finalizada Automáticamente',
                        "Por cuestiones de que no hubo respuesta de su parte en el plazo de 24 horas, la orden {$folio} se ha tomado automáticamente como Finalizada. Muchas gracias.",
                        5,
                        $correoUser
                    );
                });

                $this->notificacionService->enviarCorreoConCopias($correoUser, new OrderMessageMail([
                    'folio'     => $folio,
                    'content'   => "Por cuestiones de que no hubo una respuesta de su parte dentro de las 24 horas posteriores a la atención, se ha tomado automáticamente como Finalizada la orden {$folio}. Muchas gracias.",
                    'remitente' => 'Departamento de Mantenimiento',
                    'url'       => $this->notificacionService->getFrontendUrl() . '/login'
                ]), $idJefeArea, true);

                continue;
            }

            // 2. Segundo recordatorio: 3 horas antes del cierre (21 horas transcurridas)
            if ($horasTranscurridas >= 21 && !$this->flujoRepository->yaSeEnvioRecordatorio($idOrder, $item->fecha_solucion, 'Recordatorio 2 - Cierre Próximo')) {
                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $idOrder,
                    'Recordatorio 2 - Cierre Próximo',
                    "Segundo recordatorio enviado al usuario (3 horas antes del cierre automático) para confirmar la orden {$folio}.",
                    5,
                    $correoUser
                );

                $this->notificacionService->enviarCorreoConCopias($correoUser, new OrderMessageMail([
                    'folio'        => $folio,
                    'content'      => "Se te hace un recordatorio para que confirmes tu orden {$folio} como finalizada. Faltan menos de 3 horas antes de que se cierre automáticamente.",
                    'remitente'    => 'Departamento de Mantenimiento',
                    'url'          => $this->notificacionService->getFrontendUrl() . '/login',
                    'url_aceptar'  => $urlAceptar,
                    'url_rechazar' => $urlRechazar,
                ]), null, false);

                continue;
            }

            // 3. Primer recordatorio: a mitad de tiempo (12 horas transcurridas)
            if ($horasTranscurridas >= 12 && !$this->flujoRepository->yaSeEnvioRecordatorio($idOrder, $item->fecha_solucion, 'Recordatorio 1 - Confirmación de Orden')) {
                $this->notificacionService->registrarBitacoraSistemaEnChat(
                    $idOrder,
                    'Recordatorio 1 - Confirmación de Orden',
                    "Primer recordatorio enviado al usuario (12 horas transcurridas) para confirmar la solución de la orden {$folio}.",
                    5,
                    $correoUser
                );

                $this->notificacionService->enviarCorreoConCopias($correoUser, new OrderMessageMail([
                    'folio'        => $folio,
                    'content'      => "Se te hace un recordatorio para que confirmes si estás conforme con la solución de tu orden {$folio} o reportes algún detalle antes de cumplirse las 24 horas.",
                    'remitente'    => 'Departamento de Mantenimiento',
                    'url'          => $this->notificacionService->getFrontendUrl() . '/login',
                    'url_aceptar'  => $urlAceptar,
                    'url_rechazar' => $urlRechazar,
                ]), null, false);
            }
        }
    }
}
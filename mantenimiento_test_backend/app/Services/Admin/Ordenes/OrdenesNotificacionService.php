<?php

namespace App\Services\Admin\Ordenes;

use App\Mail\OrderMessageMail;
use App\Repositories\Admin\Ordenes\OrdenesChatRepository;
use Carbon\Carbon;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class OrdenesNotificacionService
{
    protected OrdenesChatRepository $chatRepository;

    public function __construct(OrdenesChatRepository $chatRepository)
    {
        $this->chatRepository = $chatRepository;
    }

    public function getBackendUrl(): string
    {
        return rtrim((string) config('app.url'), '/');
    }

    public function getFrontendUrl(): string
    {
        return rtrim((string) config('app.frontend_url'), '/');
    }

    public function getMailFromAddress(): string
    {
        return trim((string) config('mail.from.address'));
    }

    public function obtenerMensajesOrden(int $idOrder)
    {
        $mensajes = $this->chatRepository->obtenerMensajesOrden($idOrder);

        return response()->json([
            'mensajes' => $mensajes,
            'mensaje'  => 'Se obtuvieron los mensajes correctamente'
        ]);
    }

    public function enviarMensajeYNotificacion(array $requestData)
    {
        DB::transaction(function () use ($requestData) {
            $this->chatRepository->registrarMensajeOrden($requestData);
            $ordenInfo = $this->chatRepository->obtenerCorreoYFolioOrden((int)$requestData['id_order']);

            $destinatario = !empty($requestData['es_admin'])
                ? ($ordenInfo->user_business_mail ?? null)
                : $this->getMailFromAddress();

            $detallesCorreo = [
                'folio'     => $ordenInfo->folio,
                'content'   => $requestData['content'],
                'remitente' => $requestData['remitente_nombre'] ?? 'Administración',
                'url'       => $this->getFrontendUrl() . '/admin/ordenes/consulta-ordenes'
            ];

            $this->enviarCorreoConCopias(
                $destinatario,
                new OrderMessageMail($detallesCorreo),
                $ordenInfo->id_users ?? null,
                true
            );
        });

        return response()->json([
            'title'   => 'Mensaje enviado',
            'mensaje' => 'El mensaje se envió y se notificó por correo correctamente'
        ]);
    }

    public function registrarBitacoraSistemaEnChat(int $idOrder, string $subject, string $content, int $idStatusOrder,
        ?string $businessMail = null, ?int $idUser = null
    ): void {
        $this->chatRepository->registrarMensajeOrden([
            'id_order'         => $idOrder,
            'id_users'         => $idUser ?: 1,
            'busines_mail'     => $businessMail ?? $this->getMailFromAddress(),
            'remitente_nombre' => 'Sistema de Mantenimiento',
            'subject'          => $subject,
            'content'          => $content,
            'id_status_order'  => $idStatusOrder,
            'es_admin'         => true,
        ]);
    }

    public function obtenerCopiasNotificacion(?int $idJefeArea = null, ?string $excluirCorreo = null): array
    {
        $copias = array_values(array_filter(array_map('trim', (array) config('mail.admin_recipients', []))));

        if (!empty($idJefeArea)) {
            $correoJefe = $this->chatRepository->obtenerCorreoUsuarioPorId((int) $idJefeArea);
            if ($correoJefe) {
                $copias[] = $correoJefe;
            }
        }

        $copias = array_unique(array_filter($copias, fn($c) => filter_var($c, FILTER_VALIDATE_EMAIL)));

        if ($excluirCorreo) {
            $excluirLower = mb_strtolower(trim($excluirCorreo));
            $copias = array_values(array_filter(
                $copias,
                fn($c) => mb_strtolower($c) !== $excluirLower
            ));
        }

        return array_values($copias);
    }

    public function enviarCorreoConCopias(?string $destinatario, Mailable $mailable, ?int $idJefeArea = null,
        bool $incluirCopias = true
    ): void {
        $destinatario = trim((string) $destinatario);
        if ($destinatario === '' || !filter_var($destinatario, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        $mail = Mail::to($destinatario);

        if ($incluirCopias) {
            $copias = $this->obtenerCopiasNotificacion($idJefeArea, $destinatario);
            if (!empty($copias)) {
                $mail->cc($copias);
            }
        }

        $mail->send($mailable);
    }

    public function construirDatosNotificacionEstatus(int $idOrder, object $ordenInfo, ?object $statusModel, int $idStatusOrder,
        array $extras = []
    ): array {
        $esGeneral   = (int)($ordenInfo->id_type_orders ?? 0) === 3
            || strtolower(trim($ordenInfo->machines ?? '')) === 'mantenimiento general';
        $machineName = $esGeneral ? 'Mantenimiento General' : ($ordenInfo->machines ?? 'Asignada');

        $esPreventivo = (int)($ordenInfo->id_type_orders ?? 0) === 7
            || str_contains(mb_strtolower((string)($ordenInfo->type_maintenances ?? '')), 'preventivo');

        $fechaEntregaFormateada = ($esPreventivo && !empty($ordenInfo->delivery_date))
            ? Carbon::parse($ordenInfo->delivery_date)->locale('es')->translatedFormat('d \d\e F \d\e Y')
            : null;

        $icono = match ($idStatusOrder) {
            2       => '&#9881;',
            3       => '&#9888;',
            5       => '&#10003;',
            6       => '&#8644;',
            7       => '&#9888;',
            default => '&#10005;',
        };

        return array_merge([
            'folio'         => $ordenInfo->folio ?? ('ORD-' . $idOrder),
            'employee_name' => $ordenInfo->employee_name ?? 'Usuario',
            'machine'       => $machineName,
            'es_general'    => $esGeneral,
            'es_preventivo' => $esPreventivo,
            'delivery_date' => $fechaEntregaFormateada,
            'status'        => $statusModel->status ?? 'Actualizado',
            'status_id'     => $idStatusOrder,
            'status_color'  => $statusModel->color ?? '#6c757d',
            'status_icon'   => $icono,
            'url'           => $this->getFrontendUrl() . '/login',
        ], $extras);
    }
}
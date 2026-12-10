<?php

namespace App\Services\Admin\Ordenes;

use App\Mail\OrderMessageMail;
use App\Mail\OrderStatusMail;
use App\Repositories\Admin\Catalogos\AreasRepository;
use App\Repositories\Admin\Catalogos\DepartamentosRepository;
use App\Repositories\Admin\Catalogos\EmpleadosRepository;
use App\Repositories\Admin\Catalogos\MaquinasCatalogoRepository;
use App\Repositories\Admin\Catalogos\MaquinasRepository;
use App\Repositories\Admin\Catalogos\PrioridadOrdenRepository;
use App\Repositories\Admin\Catalogos\TipoMantenimientoRepository;
use App\Repositories\Admin\Catalogos\TipoOrdenRepository;
use App\Repositories\Admin\Ordenes\OrdenesRepository;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class OrdenesService
{
    protected OrdenesRepository           $ordenesRepository;
    protected AreasRepository             $areasRepository;
    protected DepartamentosRepository     $departamentosRepository;
    protected EmpleadosRepository         $empleadosRepository;
    protected MaquinasRepository          $maquinasRepository;
    protected TipoMantenimientoRepository $tipoMantenimientoRepository;
    protected TipoOrdenRepository         $tipoOrdenRepository;
    protected PrioridadOrdenRepository    $prioridadOrdenRepository;
    protected MaquinasCatalogoRepository  $maquinasCatalogoRepository;

    public function __construct(
        OrdenesRepository           $OrdenesRepository,
        AreasRepository             $AreasRepository,
        DepartamentosRepository     $DepartamentosRepository,
        EmpleadosRepository         $EmpleadosRepository,
        MaquinasRepository          $MaquinasRepository,
        TipoMantenimientoRepository $TipoMantenimientoRepository,
        TipoOrdenRepository         $TipoOrdenRepository,
        PrioridadOrdenRepository    $PrioridadOrdenRepository,
        MaquinasCatalogoRepository  $MaquinasCatalogoRepository,
    ) {
        $this->ordenesRepository             = $OrdenesRepository;
        $this->areasRepository               = $AreasRepository;
        $this->departamentosRepository       = $DepartamentosRepository;
        $this->empleadosRepository           = $EmpleadosRepository;
        $this->maquinasRepository            = $MaquinasRepository;
        $this->tipoMantenimientoRepository   = $TipoMantenimientoRepository;
        $this->tipoOrdenRepository           = $TipoOrdenRepository;
        $this->prioridadOrdenRepository      = $PrioridadOrdenRepository;
        $this->maquinasCatalogoRepository    = $MaquinasCatalogoRepository;
    }

    private function getBackendUrl(): string
    {
        return rtrim((string) config('app.url'), '/');
    }

    private function getFrontendUrl(): string
    {
        return rtrim((string) config('app.frontend_url'), '/');
    }

    private function getMailFromAddress(): string
    {
        return trim((string) config('mail.from.address'));
    }

    public function verificarPermisoUsuario(Request $request, string $slug): bool
    {
        $idUser = $request->input('id_users_auth') ?? $request->attributes->get('id_users_auth');

        if (!$idUser) {
            $header = $request->header('Authorization');
            if ($header && str_starts_with($header, 'Bearer ')) {
                $token   = str_replace('Bearer ', '', $header);
                $session = $this->ordenesRepository->obtenerSesionPorToken($token);
                if ($session) {
                    $idUser = $session->id_users;
                }
            }
        }

        if (!$idUser) {
            return false;
        }

        $user = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
        if (!$user) {
            return false;
        }

        if ((int)$user->id_rol_users === 2) {
            return true;
        }

        return $this->ordenesRepository->verificarPermisoPorUsuarioYSlug((int)$user->id_users, $slug);
    }

    public function obtenerRecursosRegistroOrden(mixed $idUser = null)
    {
        $areas             = $this->areasRepository->obtenerListaAreas();
        $maquinas          = $this->maquinasRepository->obtenerListaMaquinas();
        $departamentos     = $this->departamentosRepository->obtenerListaDepartamentos();
        $empleados         = $this->empleadosRepository->obtenerListaEmpleados();
        $tipoMantenimiento = $this->tipoMantenimientoRepository->obtenerListatipoMantenimientos();
        $tipoOrden         = $this->tipoOrdenRepository->obtenerListaTipoOrden();
        $prioridadOrden    = $this->prioridadOrdenRepository->obtenerListaPrioridadOrden();
        $maquinasCatalogo  = $this->maquinasCatalogoRepository->obtenerListaCatalogoMaquina();

        if ($idUser) {
            $userRecord = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
            if ($userRecord && (int)$userRecord->id_rol_users === 1) {
                $tiposOrdenPermitidos = $this->filtrarTiposOrdenPorDepartamento((int)$userRecord->id_departament, 1);

                if (!empty($tiposOrdenPermitidos)) {
                    $tipoOrden = collect($tipoOrden)
                        ->filter(fn($tipo) => in_array((int)$tipo->id_type_orders, $tiposOrdenPermitidos, true))
                        ->values();
                }
            }
        }

        $tipoOrden = collect($tipoOrden)->map(function ($tipo) {
            $tipo->id_area_default = $this->obtenerAreaPorTipoOrden((int)$tipo->id_type_orders);
            return $tipo;
        })->values();

        return response()->json([
            'mensaje'  => 'Se obtuvo los recursos correctamente',
            'recursos' => [
                'listaareas'             => $areas,
                'listamaquinas'          => $maquinas,
                'listadepartamentos'     => $departamentos,
                'listaempleados'         => $empleados,
                'listatipomantenimiento' => $tipoMantenimiento,
                'listatipoorden'         => $tipoOrden,
                'listaprioridadorden'    => $prioridadOrden,
                'listacatalogomaquina'   => $maquinasCatalogo,
            ]
        ]);
    }

    public function obtenerEmpleadosPorDepartamento(int $idDepartamento)
    {
        $empleados = $this->empleadosRepository->obtenerEmpleadosPorDepartamento($idDepartamento);

        return response()->json([
            'empleados' => $empleados,
            'mensaje'   => 'Se obtuvieron los empleados del departamento correctamente'
        ]);
    }

    private function filtrarTiposOrdenPorDepartamento(int $idDepartamento, ?int $idRolUsuario = null): array
    {
        if (in_array((int)$idRolUsuario, [2, 3], true) || in_array($idDepartamento, [8, 22], true)) {
            return [];
        }

        return match ($idDepartamento) {
            10      => [3, 1],       // Manufactura CNC
            12      => [3, 2],       // Producción Plástico
            3       => [3, 5],       // Almacén
            15, 23  => [3, 2, 5],    // Servicio Técnico
            9       => [3, 6],       // Servicios Generales
            default => [3],          // Resto de departamentos -> Solo Mantenimiento General
        };
    }

    private function obtenerAreaPorTipoOrden(int $idTipoOrden): ?int
    {
        return match ($idTipoOrden) {
            1       => 1, // Maquinaria CNC -> NAVE-1
            2       => 2, // Maquinaria PPL -> NAVE-2
            5       => 3, // Maquinaria ALM -> NAVE-3
            6       => 4, // Maquinaria SRV -> SERVICIOS
            default => null,
        };
    }

    private function obtenerAreaPorDepartamento(int $idDepartamento): ?int
    {
        return match ($idDepartamento) {
            10      => 1, // Manufactura CNC -> NAVE-1
            12      => 2, // Producción Plástico -> NAVE-2
            3       => 3, // Almacén -> NAVE-3
            9       => 4, // Servicios Generales -> SERVICIOS
            default => null,
        };
    }

    private function normalizarCamposSegunTipoOrden(array $orden, ?int $idRolUsuario = null): array
    {
        $idTipoOrden = (int)($orden['id_type_orders'] ?? 0);

        if ($idTipoOrden === 3) {
            $orden['id_area']         = null;
            $orden['id_cat_machines'] = null;
            $orden['id_machines']     = null;
        } else {
            $areaPorTipo = $this->obtenerAreaPorTipoOrden($idTipoOrden);
            if ($areaPorTipo !== null) {
                $orden['id_area'] = $areaPorTipo;
            }
        }

        $esPreventivoPorTipoOrden     = $idTipoOrden === 7;
        $esPreventivoPorMantenimiento = false;

        if (!empty($orden['id_type_maintenances'])) {
            $tipoMantObj = $this->ordenesRepository->obtenerTipoMantenimientoPorId((int)$orden['id_type_maintenances']);
            $tipoMant    = $tipoMantObj->type_maintenances ?? '';

            $esPreventivoPorMantenimiento = $tipoMant !== '' && str_contains(mb_strtolower((string)$tipoMant), 'preventivo');
        }

        if (!$esPreventivoPorTipoOrden && !$esPreventivoPorMantenimiento) {
            $orden['delivery_date'] = null;
        }

        return $orden;
    }

    private function registrarBitacoraSistemaEnChat(
        int $idOrder,
        string $subject,
        string $content,
        int $idStatusOrder,
        ?string $businessMail = null,
        ?int $idUser = null
    ): void {
        $this->ordenesRepository->registrarMensajeOrden([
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

    private function obtenerCopiasNotificacion(?int $idJefeArea = null, ?string $excluirCorreo = null): array
    {
        $copias = array_values(array_filter(array_map('trim', (array) config('mail.admin_recipients', []))));

        if (!empty($idJefeArea)) {
            $correoJefe = $this->ordenesRepository->obtenerCorreoUsuarioPorId((int) $idJefeArea);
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

    private function enviarCorreoConCopias(?string $destinatario, Mailable $mailable, ?int $idJefeArea = null, bool $incluirCopias = true): void
    {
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

    private function construirDatosNotificacionEstatus(
        int $idOrder,
        object $ordenInfo,
        ?object $statusModel,
        int $idStatusOrder,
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

    public function obtenerTiposOrdenPorDepartamento(int $idDepartamento, ?int $idUser = null)
    {
        $idRolUsuario = null;
        if ($idUser) {
            $userRecord   = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
            $idRolUsuario = $userRecord ? (int)$userRecord->id_rol_users : null;
        }

        $todosTiposOrden      = $this->tipoOrdenRepository->obtenerListaTipoOrden();
        $tiposOrdenPermitidos = $this->filtrarTiposOrdenPorDepartamento($idDepartamento, $idRolUsuario);

        $tiposOrden = empty($tiposOrdenPermitidos)
            ? $todosTiposOrden
            : collect($todosTiposOrden)->filter(function ($tipoOrden) use ($tiposOrdenPermitidos) {
                return in_array((int)$tipoOrden->id_type_orders, $tiposOrdenPermitidos, true);
            })->values();

        $tiposOrden = collect($tiposOrden)->map(function ($tipo) {
            $tipo->id_area_default = $this->obtenerAreaPorTipoOrden((int)$tipo->id_type_orders);
            return $tipo;
        })->values();

        return response()->json([
            'tipos_orden'     => $tiposOrden,
            'id_area_default' => $this->obtenerAreaPorDepartamento($idDepartamento),
            'mensaje'         => 'Se obtuvieron los tipos de orden del departamento correctamente'
        ]);
    }

    public function registrarOrden(array $orden, array|UploadedFile|null $files = null, mixed $idUser = null)
    {
        $idRolUsuario = 1;

        if ($idUser) {
            $userRecord = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
            if ($userRecord) {
                $idRolUsuario = (int)$userRecord->id_rol_users;

                if ($idRolUsuario === 1) {
                    $orden['id_employee']     = $userRecord->id_employee;
                    $orden['id_departaments'] = $userRecord->id_departament;
                    $orden['id_users']        = null;

                    $tiposOrdenPermitidos = $this->filtrarTiposOrdenPorDepartamento((int)$userRecord->id_departament, 1);
                    if (!empty($tiposOrdenPermitidos) && !in_array((int)($orden['id_type_orders'] ?? 0), $tiposOrdenPermitidos, true)) {
                        $orden['id_type_orders'] = $tiposOrdenPermitidos[0];
                    }
                }
            }
        }

        $orden = $this->normalizarCamposSegunTipoOrden($orden, $idRolUsuario);

        $rutasEvidencia = $this->guardarArchivosEnDisco($files, 'orders');

        $registro = DB::transaction(function () use ($orden, $rutasEvidencia, $idUser) {
            $nuevaOrden = $this->ordenesRepository->registrarOrdenes($orden);

            if (!empty($rutasEvidencia)) {
                $this->ordenesRepository->registrarEvidenciasOrden((int)$nuevaOrden->id_order, $rutasEvidencia);
            }

            $folio = 'ORD-' . $nuevaOrden->id_order;
            $this->registrarBitacoraSistemaEnChat(
                (int)$nuevaOrden->id_order,
                'Orden Creada - Recibido',
                "Se ha creado la orden {$folio} en estatus Recibido y se ha notificado al departamento de mantenimiento.",
                1,
                null,
                $idUser ? (int)$idUser : null
            );

            return $nuevaOrden;
        });

        $empleado        = $this->ordenesRepository->obtenerEmpleadoPorId((int)$orden['id_employee']);
        $nombreRemitente = $empleado ? ($empleado->Name ?? $empleado->name ?? 'Usuario del Sistema') : 'Usuario del Sistema';
        $fechaEntrega    = !empty($registro->delivery_date)
            ? Carbon::parse($registro->delivery_date)->locale('es')->translatedFormat('d \d\e F \d\e Y')
            : null;
        $idJefeArea      = !empty($orden['id_users']) ? (int)$orden['id_users'] : null;

        // 1. Correo directo al solicitante de la orden
        if ($empleado && !empty($empleado->busines_mail)) {
            $mensajeUsuario = $fechaEntrega
                ? "Has creado una orden de mantenimiento preventivo. Tu orden estará lista para la fecha: {$fechaEntrega}."
                : 'Has creado una orden y en seguida se ha notificado al de mantenimiento sobre tu orden, pronto recibirás más información sobre tu orden.';

            $detallesUsuario = [
                'folio'         => 'ORD-' . $registro->id_order,
                'content'       => $mensajeUsuario,
                'remitente'     => $nombreRemitente,
                'delivery_date' => $fechaEntrega,
                'url'           => $this->getFrontendUrl() . '/login'
            ];
            $this->enviarCorreoConCopias($empleado->busines_mail, new OrderMessageMail($detallesUsuario), null, false);
        }

        // 2. Correo a Mantenimiento con CC a MAIL_ADMIN_RECIPIENTS + Jefe de Área
        $correoAdmin = $this->getMailFromAddress();
        if ($correoAdmin !== '') {
            $detallesAdmin = [
                'folio'         => 'ORD-' . $registro->id_order,
                'content'       => 'Tienes una nueva orden (ORD-' . $registro->id_order . '), deseas darle seguimiento dale click para entrar a la plataforma.',
                'remitente'     => $nombreRemitente,
                'delivery_date' => $fechaEntrega,
                'url'           => $this->getFrontendUrl() . '/login'
            ];
            $this->enviarCorreoConCopias($correoAdmin, new OrderMessageMail($detallesAdmin), $idJefeArea, true);
        }

        return response()->json([
            'mensaje' => 'Se registró exitosamente con éxito',
            'title'   => 'Registro exitoso',
            'pkOrden' => (int)$registro->id_order
        ]);
    }

    public function cancelarOrden(int $id_order)
    {
        $ordenes = $this->ordenesRepository->cancelarOrden($id_order);

        return response()->json([
            'ordenes' => $ordenes,
            'mensaje' => 'Se ha cancelado la orden con éxito'
        ], 200);
    }

    public function eliminarOrden(int $id_order)
    {
        $this->ordenesRepository->eliminarOrden($id_order);

        return response()->json([
            'mensaje' => 'La orden ha sido eliminada correctamente.',
            'title'   => 'Se elimino la orden con éxito'
        ], 200);
    }

    public function obtenerStatusOrdenes()
    {
        $ordenes = $this->ordenesRepository->obtenerStatusOrdenes();

        return response()->json([
            'ordenes' => $ordenes,
            'mensaje' => 'Se obtuvo la información de ordenes'
        ]);
    }

    public function ObtenerListaGeneralOrdenes(int $pkArea, int $pkStatus, int $idUser, int $pkTipoOrden = 0)
    {
        $pkRol      = 1;
        $idEmployee = null;

        if ($idUser) {
            $userRecord = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
            if ($userRecord) {
                $pkRol      = (int)$userRecord->id_rol_users;
                $idEmployee = $userRecord->id_employee;
            }
        }

        if ($pkRol === 1 && !$idEmployee) {
            $idEmployee = -9999;
        }

        $ordenes = $this->ordenesRepository->ObtenerListaGeneralOrdenes(
            $pkRol === 1 ? 0 : $pkArea,
            $pkStatus,
            $pkRol === 1 ? $idEmployee : null,
            $pkRol === 1 ? 0 : $pkTipoOrden
        );

        return response()->json([
            'ordenes' => $ordenes,
            'mensaje' => 'Se obtuvo la información de ordenes'
        ]);
    }

    public function obtenerDetalleOrden(int $pkOrden)
    {
        $orden             = $this->ordenesRepository->obtenerDetalleOrden($pkOrden);
        $usuariosAsignados = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($pkOrden);
        $evidencias        = $this->ordenesRepository->obtenerEvidenciaOrden($pkOrden, $this->getBackendUrl());

        return response()->json([
            'orden'             => $orden,
            'usuariosAsignados' => $usuariosAsignados,
            'evidencias'        => $evidencias,
            'mensaje'           => 'Se obtuvo la información correcta'
        ]);
    }

    public function eliminarEvidenciaOrden(int $id)
    {
        $this->ordenesRepository->eliminarEvidenciaOrden($id);

        return response()->json([
            'mensaje' => 'Evidencia eliminada correctamente'
        ]);
    }

    public function actualizarOrden(array $orden, array|UploadedFile|null $files = null, mixed $idUser = null)
    {
        $id           = (int)$orden['pkOrden'];
        $idRolUsuario = 1;

        if ($idUser) {
            $userRecord = $this->ordenesRepository->obtenerUsuarioPorId((int)$idUser);
            if ($userRecord) {
                $idRolUsuario = (int)$userRecord->id_rol_users;
            }
        }

        $ordenAnterior = $this->ordenesRepository->obtenerDetalleOrden($id);
        $orden         = $this->normalizarCamposSegunTipoOrden($orden, $idRolUsuario);

        DB::transaction(function () use ($id, $orden, $files) {
            $this->ordenesRepository->actualizarOrden($id, $orden);

            if ($files) {
                $rutas         = [];
                $listaArchivos = is_array($files) ? $files : [$files];

                foreach ($listaArchivos as $file) {
                    $rutas[] = $file->store('ordenes', 'public');
                }

                $this->ordenesRepository->actualizarEvidencias($id, $rutas);
            }
        });

        $fechaAnterior = !empty($ordenAnterior->delivery_date) ? substr((string)$ordenAnterior->delivery_date, 0, 10) : null;
        $fechaNueva    = !empty($orden['delivery_date']) ? substr((string)$orden['delivery_date'], 0, 10) : null;

        if ($fechaNueva && $fechaAnterior !== $fechaNueva) {
            $ordenInfo         = $this->ordenesRepository->obtenerCorreoYFolioOrden($id);
            $statusModel       = $this->ordenesRepository->obtenerStatusPorId((int)($ordenAnterior->id_status_order ?? 1));
            $tecnicosAsignados = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($id)->toArray();

            if (!empty($ordenInfo->user_business_mail)) {
                $correoData = $this->construirDatosNotificacionEstatus(
                    $id,
                    $ordenInfo,
                    $statusModel,
                    (int)($ordenAnterior->id_status_order ?? 1),
                    !empty($tecnicosAsignados) ? ['technicians' => $tecnicosAsignados] : []
                );

                $this->enviarCorreoConCopias(
                    $ordenInfo->user_business_mail,
                    new OrderStatusMail($correoData),
                    $ordenInfo->id_users ?? null,
                    true
                );
            }
        }

        return response()->json([
            'title'    => 'Actualización exitosa',
            'mensajes' => 'Se actualizó correctamente el orden',
            'pkOrden'  => $id
        ]);
    }

    public function asignarOrden(int $pkOrden, mixed $idUsuario)
    {
        if (!$pkOrden || !is_array($idUsuario)) {
            return response()->json([
                'mensaje' => 'Datos invalidos'
            ], 400);
        }

        if (empty($idUsuario)) {
            return response()->json([
                'mensaje' => 'Debes asignar al menos un usuario'
            ], 400);
        }

        $cambioAAbierto = false;

        DB::transaction(function () use ($pkOrden, $idUsuario, &$cambioAAbierto) {
            $this->ordenesRepository->depurarAsignacionesOrden($pkOrden);

            foreach ($idUsuario as $usuario) {
                $this->ordenesRepository->asignarOrden([
                    'id_order' => $pkOrden,
                    'id_users' => (int)$usuario
                ]);
            }

            $cambioAAbierto = $this->ordenesRepository->abrirOrdenSiEstaRecibida($pkOrden);
        });

        $ordenInfo          = $this->ordenesRepository->obtenerCorreoYFolioOrden($pkOrden);
        $tecnicosAsignados  = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($pkOrden)->toArray();
        $statusModel        = $this->ordenesRepository->obtenerStatusPorId(2);
        $correoDestinatario = $ordenInfo->user_business_mail ?? null;
        $folio              = $ordenInfo->folio ?? ('ORD-' . $pkOrden);
        $listaNombres       = implode(', ', $tecnicosAsignados);

        $this->registrarBitacoraSistemaEnChat(
            $pkOrden,
            'Orden Abierta - Técnicos Asignados',
            "La orden {$folio} pasó a estatus Abierto. Técnicos asignados: {$listaNombres}.",
            2,
            $correoDestinatario
        );

        if (!empty($correoDestinatario) && $ordenInfo) {
            $correoData = $this->construirDatosNotificacionEstatus(
                $pkOrden,
                $ordenInfo,
                $statusModel,
                2,
                ['technicians' => $tecnicosAsignados]
            );

            $this->enviarCorreoConCopias(
                $correoDestinatario,
                new OrderStatusMail($correoData),
                $ordenInfo->id_users ?? null,
                true
            );
        }

        return response()->json([
            'title'           => 'Asignación exitosa',
            'mensaje'         => $cambioAAbierto
                ? 'Técnicos asignados correctamente, la orden pasó a estatus Abierto y se notificó al solicitante.'
                : 'Técnicos asignados y notificados correctamente.',
            'id_status_order' => 2,
            'tecnicos'        => $tecnicosAsignados
        ]);
    }

    public function obtenerUsuariosAsignacion(int $pkOrden)
    {
        $usuarios  = $this->ordenesRepository->obtenerUsuariosAsignacion();
        $asignados = $this->ordenesRepository->obtenerIdsUsuariosAsignadosOrden($pkOrden);

        $usuarios = $usuarios->map(function ($value) use ($asignados) {
            return [
                'value'   => $value->id_users,
                'label'   => trim("{$value->Name} {$value->Paternal} {$value->Maternal}"),
                'checked' => $asignados->contains($value->id_users)
            ];
        });

        return response()->json([
            'usuarios' => $usuarios
        ]);
    }

    public function obtenerMaquinasFiltradasPorAreaYCat(int $pkArea, int $pkCatalogoMaquina)
    {
        $maquinas = $this->maquinasRepository->obtenerMaquinasPorAreaYCategoria($pkArea, $pkCatalogoMaquina);

        return response()->json([
            'maquinas' => $maquinas,
            'mensaje'  => 'Se obtuvieron las máquinas filtradas correctamente'
        ]);
    }

    public function obtenerMensajesOrden(int $id_order)
    {
        $mensajes = $this->ordenesRepository->obtenerMensajesOrden($id_order);

        return response()->json([
            'mensajes' => $mensajes,
            'mensaje'  => 'Se obtuvieron los mensajes correctamente'
        ]);
    }

    public function enviarMensajeYNotificacion(array $requestData)
    {
        DB::transaction(function () use ($requestData) {
            $this->ordenesRepository->registrarMensajeOrden($requestData);
            $ordenInfo = $this->ordenesRepository->obtenerCorreoYFolioOrden((int)$requestData['id_order']);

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

            $this->ordenesRepository->cambiarStatusOrder($id_order, $id_status_order);

            $ordenInfo         = $this->ordenesRepository->obtenerCorreoYFolioOrden($id_order);
            $statusModel       = $this->ordenesRepository->obtenerStatusPorId($id_status_order);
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

                $this->ordenesRepository->registrarSolucionOrden($payloadSolucion);

                $rutasResolucion = $this->guardarArchivosEnDisco($files, 'resolution');
                if (!empty($rutasResolucion)) {
                    $this->ordenesRepository->registrarImagenesResolucion($id_order, $rutasResolucion);
                }

                $solutionData    = $this->ordenesRepository->obtenerDetalleSolucionOrden($id_order);
                $quiereEnviarPdf = isset($data['enviar_pdf']) ? filter_var($data['enviar_pdf'], FILTER_VALIDATE_BOOLEAN) : false;

                if ($quiereEnviarPdf) {
                    $datosPdf = $this->generarPdfOrden($id_order);
                    if ($datosPdf) {
                        $pdfContentAlVuelo = $datosPdf['pdf']->output();
                    }
                }

                $this->registrarBitacoraSistemaEnChat(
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

                $this->registrarBitacoraSistemaEnChat(
                    $id_order,
                    'Orden En Proceso',
                    $textoChat,
                    $id_status_order,
                    $correoDestino,
                    (int)($data['id_users'] ?? 1)
                );
            } elseif ($id_status_order === 4) {
                $textoChat = "La orden {$folio} ha sido Cancelada. Motivo: {$comentario}";

                $this->registrarBitacoraSistemaEnChat(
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

                $this->registrarBitacoraSistemaEnChat(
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
                    $baseUrl                = $this->getBackendUrl() . '/api/ordenes/calificar-solucion';
                    $extras['solution']     = $solutionData;
                    $extras['url_aceptar']  = "{$baseUrl}?id_order={$id_order}&respuesta=aceptado";
                    $extras['url_rechazar'] = "{$baseUrl}?id_order={$id_order}&respuesta=rechazado";
                }

                $correoData = $this->construirDatosNotificacionEstatus(
                    $id_order,
                    $ordenInfo,
                    $statusModel,
                    $id_status_order,
                    $extras
                );

                $this->enviarCorreoConCopias(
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
        $ordenInfo           = $this->ordenesRepository->obtenerCorreoYFolioOrden($id_order);
        $correoMantenimiento = $this->getMailFromAddress();
        $idJefeArea          = $ordenInfo->id_users ?? null;
        $folio               = $ordenInfo->folio ?? ('ORD-' . $id_order);

        if ($respuesta === 'aceptado') {
            DB::transaction(function () use ($id_order, $ordenInfo, $folio) {
                $this->ordenesRepository->cambiarStatusOrder($id_order, 5);

                $this->registrarBitacoraSistemaEnChat(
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
                'url'       => $this->getFrontendUrl() . '/admin/ordenes/detalle/' . $id_order
            ];
            $this->enviarCorreoConCopias($correoMantenimiento, new OrderMessageMail($detallesExito), $idJefeArea, true);

            return view('ordenes.mensajes-respuesta', [
                'titulo'  => '¡Muchas gracias!',
                'mensaje' => 'Agradecemos su confirmación. La orden ' . $folio . ' ha quedado concluida satisfactoriamente.',
                'tipo'    => 'success'
            ]);
        }

        // Si el usuario rechaza la solución -> Estatus 7 (Rechazado)
        DB::transaction(function () use ($id_order, $ordenInfo, $folio) {
            $this->ordenesRepository->cambiarStatusOrder($id_order, 7);

            $this->registrarBitacoraSistemaEnChat(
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
            'url'       => $this->getFrontendUrl() . '/admin/ordenes/detalle/' . $id_order
        ];
        $this->enviarCorreoConCopias($correoMantenimiento, new OrderMessageMail($detallesAlerta), $idJefeArea, true);

        return view('ordenes.mensajes-respuesta', [
            'titulo'  => 'Orden marcada como Rechazada',
            'mensaje' => 'La orden ' . $folio . ' ha cambiado a estatus Rechazado y se notificó al departamento de mantenimiento para su revisión.',
            'tipo'    => 'warning'
        ]);
    }

    public function generarPdfOrden(int $pkOrden)
    {
        $datosPdf = $this->ordenesRepository->obtenerDatosPdfOrden($pkOrden, $this->getBackendUrl());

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

    public function insertarPdfEnChat(int $id_order, int $id_user = 1)
    {
        $publicUrl = DB::transaction(function () use ($id_order, $id_user) {
            $datosPdf = $this->generarPdfOrden($id_order);

            if (!$datosPdf) {
                throw new Exception('No se pudo generar el PDF de la orden.');
            }

            $pdf      = $datosPdf['pdf'];
            $folio    = $datosPdf['folio'];
            $fileName = 'Reporte_' . $folio . '_' . time() . '.pdf';
            $path     = 'ordenes_pdfs/' . $fileName;

            Storage::disk('public')->put($path, $pdf->output());

            $url       = $this->getBackendUrl() . '/storage/' . $path;
            $ordenInfo = $this->ordenesRepository->obtenerCorreoYFolioOrden($id_order);

            $mensajeData = [
                'id_order'        => $id_order,
                'id_users'        => $id_user,
                'busines_mail'    => $ordenInfo->user_business_mail ?? $this->getMailFromAddress(),
                'subject'         => 'Reporte de Orden Finalizada',
                'content'         => 'Se ha generado el reporte final de la orden. Puedes descargarlo en el siguiente enlace: ' . $url,
                'id_status_order' => 5,
                'es_admin'        => true
            ];

            $this->ordenesRepository->registrarMensajeOrden($mensajeData);

            return $url;
        });

        return [
            'title'   => 'PDF Enviado',
            'mensaje' => 'El PDF se ha insertado en el chat correctamente.',
            'url'     => $publicUrl
        ];
    }

    private function guardarArchivosEnDisco(array|UploadedFile|null $files, string $carpeta): array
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

    public function obtenerUsuariosPorDepartamento(int $idDepartamento)
    {
        $usuarios = $this->ordenesRepository->obtenerUsuariosPorDepartamento($idDepartamento);

        return response()->json([
            'usuarios' => $usuarios,
            'mensaje'  => 'Se obtuvieron los usuarios del departamento correctamente'
        ]);
    }

    private function obtenerIdsCategoriasPorArea(int $pkArea): array
    {
        return match ($pkArea) {
            1       => [1, 2, 3, 4, 5, 6, 7, 9], // NAVE-1
            2       => [11, 12],                 // NAVE-2
            3       => [13, 16],                 // NAVE-3
            4       => [8, 14, 15],              // SERVICIOS
            default => [],
        };
    }

    public function obtenerCategoriasMaquinaPorArea(int $pkArea, mixed $idUser = null)
    {
        $idsCategorias = $this->obtenerIdsCategoriasPorArea($pkArea);
        $categorias    = $this->ordenesRepository->obtenerCategoriasMaquinaPorIds($idsCategorias);

        return response()->json([
            'categorias' => $categorias,
            'mensaje'    => 'Se obtuvieron las categorías de máquina por área correctamente'
        ]);
    }
}
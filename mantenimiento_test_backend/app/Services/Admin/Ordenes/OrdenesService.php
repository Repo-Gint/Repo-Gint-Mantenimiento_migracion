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
use App\Repositories\Admin\Ordenes\OrdenesArchivosRepository;
use App\Repositories\Admin\Ordenes\OrdenesChatRepository;
use App\Repositories\Admin\Ordenes\OrdenesFlujoRepository;
use App\Repositories\Admin\Ordenes\OrdenesRepository;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class OrdenesService
{
    protected OrdenesRepository           $ordenesRepository;
    protected OrdenesFlujoRepository      $flujoRepository;
    protected OrdenesChatRepository       $chatRepository;
    protected OrdenesArchivosRepository   $archivosRepository;
    protected OrdenesFlujoService         $flujoService;
    protected OrdenesNotificacionService  $notificacionService;
    protected OrdenesDocumentoService     $documentoService;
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
        OrdenesFlujoRepository      $flujoRepository,
        OrdenesChatRepository       $chatRepository,
        OrdenesArchivosRepository   $archivosRepository,
        OrdenesFlujoService         $flujoService,
        OrdenesNotificacionService  $notificacionService,
        OrdenesDocumentoService     $documentoService,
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
        $this->flujoRepository               = $flujoRepository;
        $this->chatRepository                = $chatRepository;
        $this->archivosRepository            = $archivosRepository;
        $this->flujoService                  = $flujoService;
        $this->notificacionService           = $notificacionService;
        $this->documentoService              = $documentoService;
        $this->areasRepository               = $AreasRepository;
        $this->departamentosRepository       = $DepartamentosRepository;
        $this->empleadosRepository           = $EmpleadosRepository;
        $this->maquinasRepository            = $MaquinasRepository;
        $this->tipoMantenimientoRepository   = $TipoMantenimientoRepository;
        $this->tipoOrdenRepository           = $TipoOrdenRepository;
        $this->prioridadOrdenRepository      = $PrioridadOrdenRepository;
        $this->maquinasCatalogoRepository    = $MaquinasCatalogoRepository;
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

        $orden          = $this->normalizarCamposSegunTipoOrden($orden, $idRolUsuario);
        $rutasEvidencia = $this->documentoService->guardarArchivosEnDisco($files, 'orders');

        $registro = DB::transaction(function () use ($orden, $rutasEvidencia, $idUser) {
            $nuevaOrden = $this->ordenesRepository->registrarOrdenes($orden);

            if (!empty($rutasEvidencia)) {
                $this->archivosRepository->registrarEvidenciasOrden((int)$nuevaOrden->id_order, $rutasEvidencia);
            }

            $folio = 'ORD-' . $nuevaOrden->id_order;
            $this->notificacionService->registrarBitacoraSistemaEnChat(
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

        if ($empleado && !empty($empleado->busines_mail)) {
            $mensajeUsuario = $fechaEntrega
                ? "Has creado una orden de mantenimiento preventivo. Tu orden estará lista para la fecha: {$fechaEntrega}."
                : 'Has creado una orden y en seguida se ha notificado al de mantenimiento sobre tu orden, pronto recibirás más información sobre tu orden.';

            $detallesUsuario = [
                'folio'         => 'ORD-' . $registro->id_order,
                'content'       => $mensajeUsuario,
                'remitente'     => $nombreRemitente,
                'delivery_date' => $fechaEntrega,
                'url'           => $this->notificacionService->getFrontendUrl() . '/login'
            ];
            $this->notificacionService->enviarCorreoConCopias($empleado->busines_mail, new OrderMessageMail($detallesUsuario), null, false);
        }

        $correoAdmin = $this->notificacionService->getMailFromAddress();
        if ($correoAdmin !== '') {
            $detallesAdmin = [
                'folio'         => 'ORD-' . $registro->id_order,
                'content'       => 'Tienes una nueva orden (ORD-' . $registro->id_order . '), deseas darle seguimiento dale click para entrar a la plataforma.',
                'remitente'     => $nombreRemitente,
                'delivery_date' => $fechaEntrega,
                'url'           => $this->notificacionService->getFrontendUrl() . '/login'
            ];
            $this->notificacionService->enviarCorreoConCopias($correoAdmin, new OrderMessageMail($detallesAdmin), $idJefeArea, true);
        }

        return response()->json([
            'mensaje' => 'Se registró exitosamente con éxito',
            'title'   => 'Registro exitoso',
            'pkOrden' => (int)$registro->id_order
        ]);
    }

    public function eliminarOrden(int $id_order)
    {
        $this->ordenesRepository->eliminarOrden($id_order);

        return response()->json([
            'mensaje' => 'La orden ha sido eliminada correctamente.',
            'title'   => 'Se elimino la orden con éxito'
        ], 200);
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
        $evidencias        = $this->archivosRepository->obtenerEvidenciaOrden($pkOrden, $this->notificacionService->getBackendUrl());

        return response()->json([
            'orden'             => $orden,
            'usuariosAsignados' => $usuariosAsignados,
            'evidencias'        => $evidencias,
            'mensaje'           => 'Se obtuvo la información correcta'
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

        $ordenAnterior        = $this->ordenesRepository->obtenerDetalleOrden($id);
        $orden['id_employee'] = $orden['id_employee'] ?? $ordenAnterior->id_employee;
        $orden                = $this->normalizarCamposSegunTipoOrden($orden, $idRolUsuario);

        DB::transaction(function () use ($id, $orden, $files) {
            $this->ordenesRepository->actualizarOrden($id, $orden);

            if ($files) {
                $rutas         = [];
                $listaArchivos = is_array($files) ? $files : [$files];

                foreach ($listaArchivos as $file) {
                    $rutas[] = $file->store('ordenes', 'public');
                }

                $this->archivosRepository->actualizarEvidencias($id, $rutas);
            }
        });

        $fechaAnterior = !empty($ordenAnterior->delivery_date) ? substr((string)$ordenAnterior->delivery_date, 0, 10) : null;
        $fechaNueva    = !empty($orden['delivery_date']) ? substr((string)$orden['delivery_date'], 0, 10) : null;

        if ($fechaNueva && $fechaAnterior !== $fechaNueva) {
            $ordenInfo         = $this->chatRepository->obtenerCorreoYFolioOrden($id);
            $statusModel       = $this->flujoRepository->obtenerStatusPorId((int)($ordenAnterior->id_status_order ?? 1));
            $tecnicosAsignados = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($id)->toArray();
            $folio             = $ordenInfo->folio ?? ('ORD-' . $id);
            $fechaFormateada   = Carbon::parse($fechaNueva)->locale('es')->translatedFormat('d \d\e F \d\e Y');

            $this->notificacionService->registrarBitacoraSistemaEnChat(
                $id,
                'Fecha Estimada de Entrega Asignada',
                "Se ha asignado la fecha estimada de entrega para la orden preventiva {$folio}: {$fechaFormateada}.",
                (int)($ordenAnterior->id_status_order ?? 1),
                $ordenInfo->user_business_mail ?? null,
                $idUser ? (int)$idUser : null
            );

            if (!empty($ordenInfo->user_business_mail)) {
                $correoData = $this->notificacionService->construirDatosNotificacionEstatus(
                    $id,
                    $ordenInfo,
                    $statusModel,
                    (int)($ordenAnterior->id_status_order ?? 1),
                    !empty($tecnicosAsignados) ? ['technicians' => $tecnicosAsignados] : []
                );

                $this->notificacionService->enviarCorreoConCopias(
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

            $cambioAAbierto = $this->flujoRepository->abrirOrdenSiEstaRecibida($pkOrden);
        });

        $ordenInfo          = $this->chatRepository->obtenerCorreoYFolioOrden($pkOrden);
        $tecnicosAsignados  = $this->ordenesRepository->obtenerUsuariosAsignadosOrden($pkOrden)->toArray();
        $statusModel        = $this->flujoRepository->obtenerStatusPorId(2);
        $correoDestinatario = $ordenInfo->user_business_mail ?? null;
        $folio              = $ordenInfo->folio ?? ('ORD-' . $pkOrden);
        $listaNombres       = implode(', ', $tecnicosAsignados);

        $this->notificacionService->registrarBitacoraSistemaEnChat(
            $pkOrden,
            'Orden Abierta - Técnicos Asignados',
            "La orden {$folio} pasó a estatus Abierto. Técnicos asignados: {$listaNombres}.",
            2,
            $correoDestinatario
        );

        if (!empty($correoDestinatario) && $ordenInfo) {
            $correoData = $this->notificacionService->construirDatosNotificacionEstatus(
                $pkOrden,
                $ordenInfo,
                $statusModel,
                2,
                ['technicians' => $tecnicosAsignados]
            );

            $this->notificacionService->enviarCorreoConCopias(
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

    // =========================================================================
    // Delegaciones a servicios especializados (compatibilidad total con Controller)
    // =========================================================================

    public function cancelarOrden(int $id_order)
    {
        return $this->flujoService->cancelarOrden($id_order);
    }

    public function obtenerStatusOrdenes()
    {
        return $this->flujoService->obtenerStatusOrdenes();
    }

    public function finalizarORechazarOrden(array $data, array|UploadedFile|null $files = null)
    {
        return $this->flujoService->finalizarORechazarOrden($data, $files);
    }

    public function calificarSolucionOrden(int $id_order, string $respuesta)
    {
        return $this->flujoService->calificarSolucionOrden($id_order, $respuesta);
    }

    public function obtenerMensajesOrden(int $id_order)
    {
        return $this->notificacionService->obtenerMensajesOrden($id_order);
    }

    public function enviarMensajeYNotificacion(array $requestData)
    {
        return $this->notificacionService->enviarMensajeYNotificacion($requestData);
    }

    public function eliminarEvidenciaOrden(int $id)
    {
        return $this->documentoService->eliminarEvidenciaOrden($id);
    }

    public function generarPdfOrden(int $pkOrden)
    {
        return $this->documentoService->generarPdfOrden($pkOrden);
    }

    public function insertarPdfEnChat(int $id_order, int $id_user = 1)
    {
        return $this->documentoService->insertarPdfEnChat($id_order, $id_user);
    }
}
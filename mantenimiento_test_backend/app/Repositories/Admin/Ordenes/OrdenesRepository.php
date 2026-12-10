<?php

namespace App\Repositories\Admin\Ordenes;

use App\Models\TblOrdenesAsignacion;
use App\Models\Tblorders;
use App\Models\TblUsuarios;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class OrdenesRepository
{
    public function obtenerSesionPorToken(string $token)
    {
        return DB::table('tbl_sessions')
            ->where('token', $token)
            ->orWhere('token', hash('sha256', $token))
            ->first();
    }

    public function obtenerUsuarioPorId(int $idUser)
    {
        return DB::table('tbl_users')
            ->where('id_users', $idUser)
            ->first();
    }

    public function obtenerCorreoUsuarioPorId(int $idUser): ?string
    {
        $usuario = DB::table('tbl_users')
            ->leftJoin('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_users.id_employee')
            ->select('tbl_users.busines_mail as user_mail', 'tbl_employee.busines_mail as emp_mail')
            ->where('tbl_users.id_users', $idUser)
            ->first();

        if (!$usuario) {
            return null;
        }

        $correo = trim((string)($usuario->user_mail ?: $usuario->emp_mail ?: ''));
        return filter_var($correo, FILTER_VALIDATE_EMAIL) ? $correo : null;
    }

    public function verificarPermisoPorUsuarioYSlug(int $idUser, string $slug): bool
    {
        return DB::table('tbl_user_permissions')
            ->join('cat_permissions', 'cat_permissions.id_permission', '=', 'tbl_user_permissions.id_permission')
            ->where('tbl_user_permissions.id_users', $idUser)
            ->where('cat_permissions.slug', $slug)
            ->exists();
    }

    public function obtenerEmpleadoPorId(int $idEmployee)
    {
        return DB::table('tbl_employee')
            ->where('id_employee', $idEmployee)
            ->first();
    }

    public function obtenerStatusPorId(int $idStatusOrder)
    {
        return DB::table('cat_status_order')
            ->where('id_status_order', $idStatusOrder)
            ->first();
    }

    public function obtenerTipoMantenimientoPorId(int $idTipoMantenimiento)
    {
        return DB::table('cat_type_maintenances')
            ->where('id_type_maintenances', $idTipoMantenimiento)
            ->first();
    }

    public function registrarOrdenes(array $ordenes)
    {
        $registro = new TblOrders();

        $registro->id_type_orders       = $ordenes['id_type_orders'];
        $registro->id_area              = !empty($ordenes['id_area']) ? $ordenes['id_area'] : null;
        $registro->id_cat_machines      = !empty($ordenes['id_cat_machines']) ? $ordenes['id_cat_machines'] : null;
        $registro->id_machines          = !empty($ordenes['id_machines']) ? $ordenes['id_machines'] : null;
        $registro->delivery_date        = !empty($ordenes['delivery_date']) ? $ordenes['delivery_date'] : null;
        $registro->id_departaments      = $ordenes['id_departaments'];
        $registro->id_employee          = $ordenes['id_employee'];
        if (Schema::hasColumn('tbl_orders', 'id_users')) {
            $registro->id_users         = !empty($ordenes['id_users']) ? $ordenes['id_users'] : null;
        }
        $registro->id_type_maintenances = $ordenes['id_type_maintenances'];
        $registro->id_status_order      = 1;
        $registro->id_priority          = $ordenes['id_priority'];
        $registro->order_folio          = $ordenes['order_folio'];
        $registro->problem_description  = $ordenes['problem_description'];
        $registro->application          = Carbon::now();
        $registro->start_date           = null;
        $registro->reassignment_date    = null;
        $registro->end_date             = null;
        $registro->save();

        return $registro;
    }

    public function registrarEvidenciasOrden(int $idOrder, array $rutas)
    {
        foreach ($rutas as $path) {
            DB::table('tbl_orders_evidence')->insert([
                'id_order'           => $idOrder,
                'url_evidence_image' => $path
            ]);
        }
    }

    public function cancelarOrden(int $id_order)
    {
        $orden = TblOrders::findOrFail($id_order);
        $orden->cancellation_date = Carbon::now();
        $orden->id_status_order   = 4;
        $orden->save();

        return $orden;
    }

    public function obtenerStatusOrdenes()
    {
        return DB::table('Cat_Status_Order')->get();
    }

    public function ObtenerListaGeneralOrdenes(int $pkArea, int $pkStatus, ?int $idEmployee = null, int $pkTipoOrden = 0)
    {
        $query = TblOrders::select(
            DB::raw("CONCAT('ORD-', tbl_orders.id_order) as folio"),
            'tbl_orders.id_order',
            'tbl_orders.id_type_orders',
            'tbl_orders.delivery_date',
            'cat_departaments.Departament_ES',
            DB::raw("COALESCE(cat_areas.area, 'Mantenimiento General') as area"),
            DB::raw("COALESCE(cat_machines.cat_machines, 'N/A') as cat_machines"),
            DB::raw("COALESCE(tbl_machines.machines, 'N/A') as machines"),
            'tbl_employee.Name',
            'cat_type_maintenances.type_maintenances',
            'cat_type_orders.type_orders',
            'cat_status_order.status',
            'cat_priority.priority',
            'tbl_orders.order_folio',
            'tbl_orders.problem_description',
            'tbl_orders.application',
            'tbl_orders.start_date',
            'tbl_orders.created_at',
            'tbl_orders.end_date'
        )
            ->leftJoin('cat_areas',         'cat_areas.id_area',                          '=', 'tbl_orders.id_area')
            ->join('cat_status_order',      'cat_status_order.id_status_order',           '=', 'tbl_orders.id_status_order')
            ->leftJoin('cat_machines',      'cat_machines.id_cat_machines',               '=', 'tbl_orders.id_cat_machines')
            ->leftJoin('tbl_machines',      'tbl_machines.id_machines',                   '=', 'tbl_orders.id_machines')
            ->join('cat_departaments',      'cat_departaments.id_departaments',           '=', 'tbl_orders.id_departaments')
            ->join('tbl_employee',          'tbl_employee.id_employee',                   '=', 'tbl_orders.id_employee')
            ->join('cat_type_maintenances', 'cat_type_maintenances.id_type_maintenances', '=', 'tbl_orders.id_type_maintenances')
            ->join('cat_type_orders',       'cat_type_orders.id_type_orders',             '=', 'tbl_orders.id_type_orders')
            ->join('cat_priority',          'cat_priority.id_priority',                   '=', 'tbl_orders.id_priority')
            ->where('tbl_orders.id_status_order', $pkStatus);

        if ($pkArea > 0) {
            $query->where('tbl_orders.id_area', $pkArea);
        }

        if ($pkTipoOrden > 0) {
            if ($pkTipoOrden === 7) {
                $query->where(function ($q) use ($pkTipoOrden) {
                    $q->where('tbl_orders.id_type_orders', $pkTipoOrden)
                      ->orWhereRaw('LOWER(cat_type_maintenances.type_maintenances) LIKE ?', ['%preventivo%']);
                });
            } else {
                $query->where('tbl_orders.id_type_orders', $pkTipoOrden);
            }
        }

        if ($idEmployee !== null) {
            $query->where('tbl_orders.id_employee', $idEmployee);
        }

        return $query->get();
    }

    public function obtenerDetalleOrden(int $pkOrden)
    {
        $columnas = [
            'tbl_orders.id_order',
            'tbl_orders.id_machines',
            'tbl_orders.id_departaments',
            'tbl_orders.id_area',
            'tbl_orders.id_employee',
            'tbl_orders.id_cat_machines',
            'tbl_orders.id_type_maintenances',
            'tbl_orders.id_type_orders',
            'tbl_orders.id_status_order',
            'tbl_orders.id_priority',
            'tbl_orders.delivery_date',
            'tbl_orders.order_folio as folio_orden',
            'tbl_orders.problem_description',
            'tbl_orders.application',
            'tbl_orders.start_date',
            'tbl_orders.end_date',
            'cat_departaments.Departament_ES',
            DB::raw("COALESCE(cat_areas.area, 'Mantenimiento General') as area"),
            DB::raw("COALESCE(cat_machines.cat_machines, 'N/A') as cat_machines"),
            DB::raw("COALESCE(tbl_machines.machines, 'N/A') as machines"),
            'tbl_employee.name as usuario',
            'tbl_employee.busines_mail',
            'cat_type_maintenances.type_maintenances',
            'cat_type_orders.type_orders',
            'cat_status_order.status',
            'cat_status_order.color',
            'cat_priority.priority'
        ];

        if (Schema::hasColumn('tbl_orders', 'id_users')) {
            $columnas[] = 'tbl_orders.id_users';
        }

        return TblOrders::select($columnas)
            ->leftJoin('cat_areas',         'cat_areas.id_area',                          '=', 'tbl_orders.id_area')
            ->join('cat_status_order',      'cat_status_order.id_status_order',           '=', 'tbl_orders.id_status_order')
            ->leftJoin('cat_machines',      'cat_machines.id_cat_machines',               '=', 'tbl_orders.id_cat_machines')
            ->leftJoin('tbl_machines',      'tbl_machines.id_machines',                   '=', 'tbl_orders.id_machines')
            ->join('cat_departaments',      'cat_departaments.id_departaments',           '=', 'tbl_orders.id_departaments')
            ->join('tbl_employee',          'tbl_employee.id_employee',                   '=', 'tbl_orders.id_employee')
            ->join('cat_type_maintenances', 'cat_type_maintenances.id_type_maintenances', '=', 'tbl_orders.id_type_maintenances')
            ->join('cat_type_orders',       'cat_type_orders.id_type_orders',             '=', 'tbl_orders.id_type_orders')
            ->join('cat_priority',          'cat_priority.id_priority',                   '=', 'tbl_orders.id_priority')
            ->where('tbl_orders.id_order', $pkOrden)
            ->first();
    }

    public function obtenerUsuariosAsignadosOrden(int $pkOrden)
    {
        return TblOrdenesAsignacion::where('tbl_orders_assignment.id_order', $pkOrden)
            ->join('tbl_users', 'tbl_users.id_users', '=', 'tbl_orders_assignment.id_users')
            ->join('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_users.id_employee')
            ->select(
                DB::raw("TRIM(CONCAT(tbl_employee.Name, ' ', COALESCE(tbl_employee.Paternal, ''), ' ', COALESCE(tbl_employee.Maternal, ''))) as nombre_completo")
            )
            ->pluck('nombre_completo');
    }

    public function abrirOrdenSiEstaRecibida(int $pkOrden): bool
    {
        $orden = TblOrders::findOrFail($pkOrden);

        if ((int)$orden->id_status_order === 1) {
            $orden->id_status_order = 2;
            if (empty($orden->start_date)) {
                $orden->start_date = Carbon::now();
            }
            $orden->save();
            return true;
        }

        return false;
    }

    public function obtenerIdsUsuariosAsignadosOrden(int $pkOrden)
    {
        return TblOrdenesAsignacion::where('id_order', $pkOrden)
            ->pluck('id_users');
    }

    public function obtenerUsuariosAsignacion()
    {
        return TblUsuarios::join('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_users.id_employee')
            ->select(
                'tbl_users.id_users',
                'tbl_employee.Name',
                'tbl_employee.Paternal',
                'tbl_employee.Maternal'
            )
            ->where('tbl_users.active', 1)
            ->whereIn('tbl_users.id_rol_users', [2, 3])
            ->get();
    }

    public function obtenerMaquinasPorAreaYCategoria(int $pkArea, int $pkCatalogoMaquina)
    {
        return DB::table('tbl_machines')
            ->where('id_area', $pkArea)
            ->where('id_cat_machines', $pkCatalogoMaquina)
            ->select('id_machines', 'machines')
            ->get();
    }

    public function obtenerEvidenciaOrden(int $pkOrden, string $baseUrl = '')
    {
        return DB::table('tbl_orders_evidence')
            ->select(
                'id_eviden_order',
                'url_evidence_image',
                DB::raw("CONCAT('{$baseUrl}/storage/', url_evidence_image) AS public_url"),
                DB::raw("CONCAT('" . public_path('storage/') . "', url_evidence_image) AS absolute_path")
            )
            ->where('id_order', $pkOrden)
            ->get();
    }

    public function obtenerResolucionOrden(int $pkOrden, string $baseUrl = '')
    {
        return DB::table('tbl_orders_resolution')
            ->select(
                'id_resolution_order',
                'id_order',
                'url_resolution_image',
                DB::raw("CONCAT('{$baseUrl}/storage/', url_resolution_image) AS public_url"),
                DB::raw("CONCAT('" . public_path('storage/') . "', url_resolution_image)")
            )
            ->where('id_order', $pkOrden)
            ->get();
    }

    public function eliminarEvidenciaOrden(int $id_eviden_order)
    {
        DB::table('tbl_orders_evidence')
            ->where('id_eviden_order', $id_eviden_order)
            ->delete();
    }

    public function actualizarOrden(int $id, array $orden)
    {
        $datosActualizar = [
            'id_machines'          => !empty($orden['id_machines']) ? $orden['id_machines'] : null,
            'id_cat_machines'      => !empty($orden['id_cat_machines']) ? $orden['id_cat_machines'] : null,
            'id_area'              => !empty($orden['id_area']) ? $orden['id_area'] : null,
            'delivery_date'        => !empty($orden['delivery_date']) ? $orden['delivery_date'] : null,
            'id_departaments'      => $orden['id_departaments'],
            'id_employee'          => $orden['id_employee'],
            'id_type_maintenances' => $orden['id_type_maintenances'],
            'id_type_orders'       => $orden['id_type_orders'],
            'id_priority'          => $orden['id_priority'],
            'order_folio'          => $orden['order_folio'],
            'problem_description'  => $orden['problem_description']
        ];

        if (Schema::hasColumn('tbl_orders', 'id_users')) {
            $datosActualizar['id_users'] = !empty($orden['id_users']) ? $orden['id_users'] : null;
        }

        TblOrders::where('id_order', $id)->update($datosActualizar);
    }

    public function actualizarEvidencias(int $id_order, array $evidencias)
    {
        DB::table('tbl_orders_evidence')
            ->where('id_order', $id_order)
            ->delete();

        $this->registrarEvidenciasOrden($id_order, $evidencias);
    }

    public function depurarAsignacionesOrden(int $pkOrden)
    {
        TblOrdenesAsignacion::where('id_order', $pkOrden)->delete();
    }

    public function asignarOrden(array $orden)
    {
        $registro = new TblOrdenesAsignacion();
        $registro->id_order        = $orden['id_order'];
        $registro->id_users        = $orden['id_users'];
        $registro->assignment_date = Carbon::now();
        $registro->save();
    }

    public function cambiarStatusOrder(int $pkOrden, int $status)
    {
        $orden = TblOrders::findOrFail($pkOrden);
        $orden->id_status_order = $status;

        if ($status === 2 && empty($orden->start_date)) {
            $orden->start_date = Carbon::now();
        } elseif ($status === 4) {
            $orden->cancellation_date = Carbon::now();
        } elseif ($status === 5) {
            $orden->end_date = Carbon::now();
        } elseif ($status === 6) {
            $orden->reassignment_date = Carbon::now();
        } elseif ($status === 7) {
            $orden->end_date = null;
        }

        return $orden->save();
    }

    public function obtenerCorreoYFolioOrden(int $id_order)
    {
        $columnas = [
            'tbl_orders.id_order',
            'tbl_orders.id_type_orders',
            'tbl_orders.id_type_maintenances',
            'tbl_orders.delivery_date',
            DB::raw("CONCAT('ORD-', tbl_orders.id_order) as folio"),
            'tbl_employee.busines_mail as user_business_mail',
            'tbl_employee.Name as employee_name',
            'cat_type_maintenances.type_maintenances',
            DB::raw("CASE WHEN tbl_orders.id_type_orders = 3 OR tbl_orders.id_machines IS NULL THEN 'Mantenimiento General' ELSE tbl_machines.machines END as machines")
        ];

        if (Schema::hasColumn('tbl_orders', 'id_users')) {
            $columnas[] = 'tbl_orders.id_users';
        }

        return DB::table('tbl_orders')
            ->select($columnas)
            ->join('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_orders.id_employee')
            ->join('cat_type_maintenances', 'cat_type_maintenances.id_type_maintenances', '=', 'tbl_orders.id_type_maintenances')
            ->leftJoin('tbl_machines', 'tbl_machines.id_machines', '=', 'tbl_orders.id_machines')
            ->where('tbl_orders.id_order', $id_order)
            ->first();
    }

    public function obtenerMensajesOrden(int $id_order)
    {
        return DB::table('tbl_chat_mesages_order')
            ->join('tbl_users', 'tbl_users.id_users', '=', 'tbl_chat_mesages_order.id_users')
            ->join('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_users.id_employee')
            ->select(
                'tbl_chat_mesages_order.id_messages_order',
                'tbl_chat_mesages_order.id_order',
                'tbl_chat_mesages_order.id_users',
                DB::raw("CONCAT(tbl_employee.Name, ' ', tbl_employee.Paternal) as remitente"),
                DB::raw("CASE WHEN tbl_users.id_rol_users IN (2, 3) THEN 1 ELSE 0 END as es_admin"),
                'tbl_chat_mesages_order.id_business_mail as business_mail',
                'tbl_chat_mesages_order.subject',
                'tbl_chat_mesages_order.content',
                'tbl_chat_mesages_order.send_date',
                'tbl_chat_mesages_order.id_status_order'
            )
            ->where('tbl_chat_mesages_order.id_order', $id_order)
            ->orderBy('tbl_chat_mesages_order.send_date', 'asc')
            ->get();
    }

    public function registrarMensajeOrden(array $data)
    {
        return DB::table('tbl_chat_mesages_order')->insertGetId([
            'id_order'         => $data['id_order'],
            'id_users'         => $data['id_users'],
            'id_business_mail' => $data['busines_mail'],
            'subject'          => $data['subject'],
            'content'          => $data['content'],
            'id_status_order'  => $data['id_status_order'] ?? 1,
            'send_date'        => Carbon::now(),
            'created_at'       => Carbon::now(),
            'updated_at'       => Carbon::now(),
        ]);
    }

    public function registrarSolucionOrden(array $data)
    {
        return DB::table('cat_solution_order')->insertGetId([
            'id_order'        => $data['id_order'],
            'id_status_order' => $data['id_status_order'],
            'id_users'        => $data['id_users'] ?? 1,
            'business_mail'   => $data['business_mail'],
            'id_coin'         => $data['id_coin'],
            'order_cost'      => $data['order_cost'],
            'resolution'      => $data['resolution'],
            'spare_parts'     => $data['spare_parts'],
            'materials'       => $data['materials'],
            'created_at'      => Carbon::now(),
            'updated_at'      => Carbon::now(),
        ]);
    }

    public function registrarImagenesResolucion(int $id_order, array $rutas)
    {
        foreach ($rutas as $path) {
            DB::table('tbl_orders_resolution')->insert([
                'id_order'             => $id_order,
                'url_resolution_image' => $path,
                'created_at'           => Carbon::now(),
                'updated_at'           => Carbon::now()
            ]);
        }
    }

    public function obtenerDetalleSolucionOrden(int $id_order)
    {
        return DB::table('cat_solution_order')
            ->join('cat_coins', 'cat_coins.id_coins', '=', 'cat_solution_order.id_coin')
            ->select(
                'cat_solution_order.*',
                'cat_coins.coin'
            )
            ->where('cat_solution_order.id_order', $id_order)
            ->first();
    }

    public function eliminarOrden(int $id_order)
    {
        $orden = TblOrders::findOrFail($id_order);
        return $orden->delete();
    }

    public function obtenerDatosPdfOrden(int $pkOrden, string $baseUrl = '')
    {
        $orden = TblOrders::select(
                'tbl_orders.id_order',
                DB::raw("CONCAT('ORD-', tbl_orders.id_order) as folio"),
                'tbl_orders.problem_description',
                'tbl_orders.application',
                'tbl_orders.start_date',
                'tbl_orders.end_date',
                'tbl_orders.order_folio',
                DB::raw("COALESCE(cat_areas.area, 'Mantenimiento General') as area"),
                'cat_departaments.Departament_ES',
                DB::raw("COALESCE(cat_machines.cat_machines, 'N/A') as cat_machines"),
                DB::raw("COALESCE(tbl_machines.machines, 'N/A') as machines"),
                'tbl_employee.Name',
                'tbl_employee.busines_mail',
                'cat_type_maintenances.type_maintenances',
                'cat_type_orders.type_orders',
                'cat_status_order.status',
                'cat_priority.priority'
            )
            ->leftJoin('cat_areas',         'cat_areas.id_area',                          '=', 'tbl_orders.id_area')
            ->join('cat_status_order',      'cat_status_order.id_status_order',           '=', 'tbl_orders.id_status_order')
            ->leftJoin('cat_machines',      'cat_machines.id_cat_machines',               '=', 'tbl_orders.id_cat_machines')
            ->leftJoin('tbl_machines',      'tbl_machines.id_machines',                   '=', 'tbl_orders.id_machines')
            ->join('cat_departaments',      'cat_departaments.id_departaments',           '=', 'tbl_orders.id_departaments')
            ->join('tbl_employee',          'tbl_employee.id_employee',                   '=', 'tbl_orders.id_employee')
            ->join('cat_type_maintenances', 'cat_type_maintenances.id_type_maintenances', '=', 'tbl_orders.id_type_maintenances')
            ->join('cat_type_orders',       'cat_type_orders.id_type_orders',             '=', 'tbl_orders.id_type_orders')
            ->join('cat_priority',          'cat_priority.id_priority',                   '=', 'tbl_orders.id_priority')
            ->where('tbl_orders.id_order', $pkOrden)
            ->first();

        if (!$orden) {
            return null;
        }

        return [
            'orden'             => $orden,
            'usuariosAsignados' => $this->obtenerUsuariosAsignadosOrden($pkOrden),
            'evidencias'        => $this->obtenerEvidenciaOrden($pkOrden, $baseUrl),
            'resoluciones'      => $this->obtenerResolucionOrden($pkOrden, $baseUrl),
            'solucion'          => $this->obtenerDetalleSolucionOrden($pkOrden)
        ];
    }

    public function registrarPdfResolucion(int $id_order, string $path)
    {
        return DB::table('tbl_orders_resolution')->insert([
            'id_order'             => $id_order,
            'url_resolution_image' => $path,
            'created_at'           => Carbon::now(),
            'updated_at'           => Carbon::now()
        ]);
    }

    public function obtenerUsuariosPorDepartamento(int $idDepartamento)
    {
        return TblUsuarios::join('tbl_employee', 'tbl_employee.id_employee', '=', 'tbl_users.id_employee')
            ->select(
                'tbl_users.id_users',
                'tbl_users.id_departament',
                'tbl_users.busines_mail',
                'tbl_employee.Name',
                'tbl_employee.Paternal',
                'tbl_employee.Maternal'
            )
            ->where('tbl_users.id_departament', $idDepartamento)
            ->where('tbl_users.active', 1)
            ->get();
    }

    public function obtenerCategoriasMaquinaPorArea(int $pkArea)
    {
        return DB::table('cat_machines')
            ->join('tbl_machines', 'tbl_machines.id_cat_machines', '=', 'cat_machines.id_cat_machines')
            ->where('tbl_machines.id_area', $pkArea)
            ->where('cat_machines.active', 1)
            ->select('cat_machines.id_cat_machines', 'cat_machines.cat_machines')
            ->distinct()
            ->orderBy('cat_machines.cat_machines', 'asc')
            ->get();
    }

    public function obtenerCategoriasMaquinaPorIds(array $idsCategorias)
    {
        if (empty($idsCategorias)) {
            return collect([]);
        }

        return DB::table('cat_machines')
            ->where('active', 1)
            ->whereIn('id_cat_machines', $idsCategorias)
            ->select('id_cat_machines', 'cat_machines')
            ->orderBy('id_cat_machines', 'asc')
            ->get();
    }
}
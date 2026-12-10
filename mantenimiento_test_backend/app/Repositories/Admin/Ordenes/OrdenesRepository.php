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

    public function actualizarOrden(int $id, array $orden): void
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

    public function eliminarOrden(int $idOrder)
    {
        $orden = TblOrders::findOrFail($idOrder);
        return $orden->delete();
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

    public function depurarAsignacionesOrden(int $pkOrden): void
    {
        TblOrdenesAsignacion::where('id_order', $pkOrden)->delete();
    }

    public function asignarOrden(array $orden): void
    {
        $registro = new TblOrdenesAsignacion();
        $registro->id_order        = $orden['id_order'];
        $registro->id_users        = $orden['id_users'];
        $registro->assignment_date = Carbon::now();
        $registro->save();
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
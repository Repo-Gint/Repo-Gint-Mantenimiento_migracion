<?php

namespace App\Repositories\Admin\Ordenes;

use App\Models\Tblorders;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class OrdenesArchivosRepository
{
    public function registrarEvidenciasOrden(int $idOrder, array $rutas): void
    {
        foreach ($rutas as $path) {
            DB::table('tbl_orders_evidence')->insert([
                'id_order'           => $idOrder,
                'url_evidence_image' => $path
            ]);
        }
    }

    public function actualizarEvidencias(int $idOrder, array $evidencias): void
    {
        DB::table('tbl_orders_evidence')
            ->where('id_order', $idOrder)
            ->delete();

        $this->registrarEvidenciasOrden($idOrder, $evidencias);
    }

    public function eliminarEvidenciaOrden(int $idEvidenOrder): void
    {
        DB::table('tbl_orders_evidence')
            ->where('id_eviden_order', $idEvidenOrder)
            ->delete();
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

    public function registrarImagenesResolucion(int $idOrder, array $rutas): void
    {
        foreach ($rutas as $path) {
            DB::table('tbl_orders_resolution')->insert([
                'id_order'             => $idOrder,
                'url_resolution_image' => $path,
                'created_at'           => Carbon::now(),
                'updated_at'           => Carbon::now()
            ]);
        }
    }

    public function registrarPdfResolucion(int $idOrder, string $path): bool
    {
        return DB::table('tbl_orders_resolution')->insert([
            'id_order'             => $idOrder,
            'url_resolution_image' => $path,
            'created_at'           => Carbon::now(),
            'updated_at'           => Carbon::now()
        ]);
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

    public function obtenerDatosPdfOrden(
        int $pkOrden,
        string $baseUrl,
        $usuariosAsignados,
        $solucion
    ): ?array {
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
            'usuariosAsignados' => $usuariosAsignados,
            'evidencias'        => $this->obtenerEvidenciaOrden($pkOrden, $baseUrl),
            'resoluciones'      => $this->obtenerResolucionOrden($pkOrden, $baseUrl),
            'solucion'          => $solucion
        ];
    }
}
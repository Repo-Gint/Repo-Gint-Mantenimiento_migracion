<?php

namespace App\Repositories\Admin\Ordenes;

use App\Models\Tblorders;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class OrdenesFlujoRepository
{
    public function obtenerStatusPorId(int $idStatusOrder)
    {
        return DB::table('cat_status_order')
            ->where('id_status_order', $idStatusOrder)
            ->first();
    }

    public function obtenerStatusOrdenes()
    {
        return DB::table('Cat_Status_Order')->get();
    }

    public function cancelarOrden(int $idOrder)
    {
        $orden = TblOrders::findOrFail($idOrder);
        $orden->cancellation_date = Carbon::now();
        $orden->id_status_order   = 4;
        $orden->save();

        return $orden;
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

    public function cambiarStatusOrder(int $pkOrden, int $status): bool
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

    public function registrarSolucionOrden(array $data): int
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

    public function obtenerDetalleSolucionOrden(int $idOrder)
    {
        return DB::table('cat_solution_order')
            ->join('cat_coins', 'cat_coins.id_coins', '=', 'cat_solution_order.id_coin')
            ->select(
                'cat_solution_order.*',
                'cat_coins.coin'
            )
            ->where('cat_solution_order.id_order', $idOrder)
            ->orderByDesc('cat_solution_order.created_at')
            ->first();
    }

    public function obtenerUltimaSolucionOrden(int $idOrder)
    {
        return DB::table('cat_solution_order')
            ->where('id_order', $idOrder)
            ->orderByDesc('created_at')
            ->first();
    }

    public function yaExisteRespuestaEvaluacion(int $idOrder, string $fechaDesde): bool
    {
        return DB::table('tbl_chat_mesages_order')
            ->where('id_order', $idOrder)
            ->where('send_date', '>=', $fechaDesde)
            ->whereIn('subject', [
                'Solución Aceptada - Finalizado',
                'Solución Rechazada por el Usuario',
                'Orden Finalizada Automáticamente'
            ])
            ->exists();
    }

    public function yaSeEnvioRecordatorio(int $idOrder, string $fechaDesde, string $subject): bool
    {
        return DB::table('tbl_chat_mesages_order')
            ->where('id_order', $idOrder)
            ->where('send_date', '>=', $fechaDesde)
            ->where('subject', $subject)
            ->exists();
    }

    public function obtenerOrdenesPendientesConfirmacion()
    {
        $subQueryUltimaSolucion = DB::table('cat_solution_order')
            ->select('id_order', DB::raw('MAX(created_at) as max_fecha'))
            ->groupBy('id_order');

        return DB::table('tbl_orders')
            ->joinSub($subQueryUltimaSolucion, 'ult', function ($join) {
                $join->on('ult.id_order', '=', 'tbl_orders.id_order');
            })
            ->join('cat_solution_order', function ($join) {
                $join->on('cat_solution_order.id_order', '=', 'ult.id_order')
                     ->on('cat_solution_order.created_at', '=', 'ult.max_fecha');
            })
            ->where('tbl_orders.id_status_order', 5)
            ->select(
                'tbl_orders.id_order',
                'cat_solution_order.created_at as fecha_solucion'
            )
            ->distinct()
            ->get();
    }
}
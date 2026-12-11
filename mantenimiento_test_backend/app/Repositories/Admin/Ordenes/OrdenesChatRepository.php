<?php

namespace App\Repositories\Admin\Ordenes;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class OrdenesChatRepository
{
    public function obtenerMensajesOrden(int $idOrder)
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
            ->where('tbl_chat_mesages_order.id_order', $idOrder)
            ->orderBy('tbl_chat_mesages_order.send_date', 'asc')
            ->get();
    }

    public function registrarMensajeOrden(array $data): int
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

    public function obtenerCorreoYFolioOrden(int $idOrder)
    {
        $columnas = [
            'tbl_orders.id_order',
            'tbl_orders.id_type_orders',
            'tbl_orders.id_type_maintenances',
            'tbl_orders.delivery_date',
            DB::raw("CONCAT('ORD-', tbl_orders.id_order) as folio"),
            DB::raw("COALESCE(NULLIF(TRIM(tbl_employee.busines_mail), ''), NULLIF(TRIM(creador_user.busines_mail), '')) as user_business_mail"),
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
            ->leftJoin('tbl_users as creador_user', 'creador_user.id_employee', '=', 'tbl_orders.id_employee')
            ->join('cat_type_maintenances', 'cat_type_maintenances.id_type_maintenances', '=', 'tbl_orders.id_type_maintenances')
            ->leftJoin('tbl_machines', 'tbl_machines.id_machines', '=', 'tbl_orders.id_machines')
            ->where('tbl_orders.id_order', $idOrder)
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
}
<?php

namespace App\Repositories\Admin\Catalogos;

use App\Models\TblEmpleados;
use Illuminate\Support\Facades\DB;

class EmpleadosRepository
{
    public function registrarEmpleado(array $empleado)
    {
        $registro = new TblEmpleados();

        $registro->id_departament = $empleado['id_departament'];
        $registro->slug           = $empleado['slug'];
        $registro->name           = $empleado['name'];
        $registro->paternal       = $empleado['paternal'];
        $registro->maternal       = $empleado['maternal'];
        $registro->active         = 1;
        $registro->save();

        return $registro->id_employee;
    }

    public function obtenerListaEmpleados(?int $idDepartamento = null, string $estado = 'todos', ?string $busqueda = null)
    {
        $query = TblEmpleados::select(
            'tbl_employee.id_employee',
            'tbl_employee.id_departament',
            'cat_departaments.Departament_ES',
            'tbl_employee.slug',
            'tbl_employee.name',
            'tbl_employee.paternal',
            'tbl_employee.maternal',
            'tbl_employee.busines_mail',
            'tbl_employee.active',
            DB::raw("
                CASE 
                    WHEN tbl_employee.active = 1 THEN 'Activo'
                    ELSE 'Inactivo'
                END as estado
            ")
        )
        ->leftJoin('cat_departaments', 'cat_departaments.id_departaments', '=', 'tbl_employee.id_departament');

        if (!empty($idDepartamento)) {
            $query->where('tbl_employee.id_departament', $idDepartamento);
        }

        if ($estado === 'activos') {
            $query->where('tbl_employee.active', 1);
        } elseif ($estado === 'inactivos') {
            $query->where('tbl_employee.active', 0);
        }

        if (!empty($busqueda)) {
            $termino = '%' . trim($busqueda) . '%';
            $query->where(function ($subquery) use ($termino) {
                $subquery->where('tbl_employee.name', 'like', $termino)
                    ->orWhere('tbl_employee.paternal', 'like', $termino)
                    ->orWhere('tbl_employee.maternal', 'like', $termino)
                    ->orWhere('tbl_employee.slug', 'like', $termino)
                    ->orWhere('tbl_employee.busines_mail', 'like', $termino);
            });
        }

        return $query->orderBy('tbl_employee.id_employee', 'desc')->get();
    }

    public function obtenerDetalleEmpleado(int $pkEmpleado)
    {
        $query = TblEmpleados::select(
            'id_employee',
            'id_departament',
            'slug',
            'name',
            'paternal',
            'maternal',
            'active'
        )
        ->where('id_employee', $pkEmpleado);

        return $query->get();
    }

    public function actualizarEmpleado(int $id, array $empleado)
    {
        $actualizar = TblEmpleados::findOrFail($id);

        $actualizar->id_departament = $empleado['id_departament'];
        $actualizar->slug           = $empleado['slug'];
        $actualizar->name           = $empleado['name'];
        $actualizar->paternal       = $empleado['paternal'];
        $actualizar->maternal       = $empleado['maternal'];
        $actualizar->save();
    }

    public function obtenerEmpleadosPorDepartamento(int $idDepartamento)
    {
        return DB::table('tbl_employee')
            ->select(
                'id_employee',
                'id_departament',
                'name',
                'paternal',
                'maternal',
            )
            ->where('id_departament', $idDepartamento)
            ->where('active', 1)
            ->get();
    }
}
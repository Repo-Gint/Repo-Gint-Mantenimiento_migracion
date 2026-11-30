<?php

namespace App\Services\Admin\Catalogos;

use App\Repositories\Admin\Catalogos\EmpleadosRepository;

class EmpleadosService
{
    protected EmpleadosRepository $empleadosRepository;

    public function __construct(
        EmpleadosRepository $empleadosRepository
    ) {

        $this->empleadosRepository = $empleadosRepository;
    }

    public function registrarEmpleado(array $empleado)
    {
        $pkEmpleado = $this->empleadosRepository->registrarEmpleado($empleado);

        return response()->json(
            [
                'pkEmpleado' => $pkEmpleado,
                'mensaje'    => 'Se registro el empleado con éxito',
                'title'      => 'Registro exitoso'
            ]
        );
    }

    public function obtenerListaEmpleados(array $filtros = [])
    {
        $idDepartamento = !empty($filtros['id_departament']) ? (int) $filtros['id_departament'] : null;
        $estado         = $filtros['estado'] ?? 'todos';
        $busqueda       = $filtros['busqueda'] ?? null;

        $empleados = $this->empleadosRepository->obtenerListaEmpleados($idDepartamento, $estado, $busqueda);

        return response()->json([
            'empleados' => $empleados,
            'mensaje'   => 'Se obtuvo la información correctamente de los empleados'
        ]);
    }

    public function obtenerDetalleEmpleado(int $pkEmpleado)
    {
        $empleados = $this->empleadosRepository->obtenerDetalleEmpleado($pkEmpleado);

        return response()->json(
            [
                'empleados'  => $empleados,
                'mensaje'    => 'Se obtuvo el detalle del empleado con exito'
            ]
        );
    }

    public function actualizarEmpleado(array $empleado)
    {
        $this->empleadosRepository->actualizarEmpleado($empleado['pkEmpleado'], $empleado['empleado']);
        return response()->json(
            [
                'title'   => 'Actualización exitosa',
                'mensaje' => 'Se actualizó correctamente el Empleado'
            ]
        );
    }
}

import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { api } from '../../../../../environments/environments';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class EmpleadosService {
  constructor(
    private http: HttpClient
  ) {}

  public registrarEmpleado(empleado: any): Observable<any> {
    return this.http.post<any>(`${api}/empleados/registrarEmpleado`, empleado);
  }

  public obtenerListaEmpleados(filtros: any = {}): Observable<any> {
    return this.http.get<any>(`${api}/empleados/obtenerListaEmpleados`, { params: filtros });
  }

  public obtenerDetalleEmpleado(pkEmpleado: number): Observable<any> {
    return this.http.get<any>(`${api}/empleados/obtenerDetalleEmpleado/${pkEmpleado}`);
  }

  public actualizarEmpleado(empleado: any): Observable<any> {
    return this.http.put<any>(`${api}/empleados/actualizarEmpleado`, empleado);
  }

  public cambiarStatusEmpleado(pkEmpleado: number): Observable<any> {
    return this.http.get<any>(`${api}/empleados/cambiarStatusEmpleado/${pkEmpleado}`);
  }
}
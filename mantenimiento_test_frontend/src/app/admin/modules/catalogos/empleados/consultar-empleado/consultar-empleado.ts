import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { EmpleadosService } from '../../../../services/api/empleados/empleados';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';
import { RegistrarEmpleado } from '../registrar-empleado/registrar-empleado';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';
import { SelectorFlipGlobal } from '../../../../components/selector-flip-global/selector-flip-global';

@Component({
  selector: 'app-consultar-empleado',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal, SelectorFlipGlobal],
  standalone: true,
  templateUrl: './consultar-empleado.html',
  styleUrl: './consultar-empleado.css',
})
export class ConsultarEmpleado {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorEmpleados: any = null;
  protected listaDepartamentos: any[] = [];

  protected filtroEstado: string = 'todos';
  protected filtroDepartamento: string = '';

  private ultimaPaginacion: Paginacion = { page: 1, perPage: 30, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal:         ModalService,
    private ch:            ChangeDetectorRef,
    private messages:      MessagesService,
    private empleados:     EmpleadosService,
    private departamentos: DepartamentosService
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
      await this.obtenerListaDepartamentos();
    }

    const filtros = {
      id_departament: this.filtroDepartamento,
      estado:         this.filtroEstado,
      busqueda:       (this.ultimaPaginacion.search || '').trim()
    };

    try {
      const respuesta: any = await this.empleados.obtenerListaEmpleados(filtros).toPromise();
      this.datosTabla = respuesta.empleados || [];
      this.empaquetarPaginacion();
    } catch (error) {
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener información de Empleados', 'error');
      }
    } finally {
      if (evento.mostrarLoader && !this.cargaInicialCompleta) {
        this.cargaInicialCompleta = true;
        this.messages.cerrarMensajes();
      }
      this.ch.markForCheck();
    }
  }

  public async obtenerListaDepartamentos(): Promise<void> {
    const respuesta: any = await this.departamentos.obtenerListaDepartamentos().toPromise();
    this.listaDepartamentos = [
      { id_departaments: '', Departament_ES: 'Todos los departamentos' },
      ...(respuesta.departaments || [])
    ];
  }

  public setFiltroEstado(nuevoEstado: string): void {
    this.filtroEstado = nuevoEstado;
    this.ultimaPaginacion.page = 1;
    this.tablaGlobal?.refrescar();
  }

  public onCambioDepartamento(): void {
    this.ultimaPaginacion.page = 1;
    this.tablaGlobal?.refrescar();
  }

  private empaquetarPaginacion(): void {
    const total = this.datosTabla.length;
    const perPage = this.ultimaPaginacion.perPage || 30;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorEmpleados = {
      data: this.datosTabla.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatusEmpleado(empleado: any): void {
    const esActivo = empleado.activo === true || empleado.activo === 1 || String(empleado.estado).toLowerCase() === 'activo';

    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${esActivo ? 'inactivar' : 'activar'} el empleado?`,
      'question',
      `${esActivo ? 'Inactivar' : 'Activar'} empleado`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.empleados.cambiarStatusEmpleado(empleado.id_employee).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado del empleado', 'error');
        }
      });
    });
  }

  public abrirModalRegistroEmpleado(pkEmpleado: number): void {
    const data: any = { pkEmpleado: pkEmpleado };
    this.modal.abrirModalConComponente(RegistrarEmpleado, data, 'md-modal');
  }
}
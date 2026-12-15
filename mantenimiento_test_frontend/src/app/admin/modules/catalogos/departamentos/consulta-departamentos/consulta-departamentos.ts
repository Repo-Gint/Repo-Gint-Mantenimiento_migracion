import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';
import { MessagesService } from '../../../../services/messages/messages';
import { RegistrarDepartamento } from '../registrar-departamento/registrar-departamento';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consulta-departamentos',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consulta-departamentos.html',
  styleUrl: './consulta-departamentos.css',
})
export class ConsultaDepartamentos {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorDepartamentos: any = null;

  protected filtroEstatus: string = '';
  protected metricas: any = {
    total_departamentos: 0,
    activos_nave: 0,
    ots_asignadas: 0,
    colaboradores_total: 0
  };

  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private departamentos: DepartamentosService,
    private messages: MessagesService,
    private ch: ChangeDetectorRef
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.departamentos.obtenerListaDepartamentos().toPromise();
      
      this.datosTabla = (respuesta.departaments || []).map((dep: any) => ({
        ...dep,
        activo: Number(dep.Active) === 1,
        estado: Number(dep.Active) === 1 ? 'Activo' : 'Inactivo'
      }));

      if (respuesta.metricas) {
        this.metricas = respuesta.metricas;
      }

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener información de Departamentos', 'error');
      }
    } finally {
      if (evento.mostrarLoader && !this.cargaInicialCompleta) {
        this.cargaInicialCompleta = true;
        this.messages.cerrarMensajes();
      }
      this.ch.markForCheck();
    }
  }

  public setFiltroEstatus(nuevoEstatus: string): void {
    this.filtroEstatus = nuevoEstatus;
    this.ultimaPaginacion.page = 1;
    this.procesarYEmpaquetarDatos();
  }

  private procesarYEmpaquetarDatos(): void {
    const query = (this.ultimaPaginacion.search || '').toLowerCase().trim();

    const resultado = this.datosTabla.filter((dep: any) => {
      const cumpleBusqueda = !query ||
        (dep.Departament_ES && dep.Departament_ES.toLowerCase().includes(query)) ||
        (dep.Departament_EN && dep.Departament_EN.toLowerCase().includes(query)) ||
        (dep.Acronym && dep.Acronym.toLowerCase().includes(query));

      const cumpleEstatus = this.filtroEstatus === '' || String(dep.Active) === String(this.filtroEstatus);

      return cumpleBusqueda && cumpleEstatus;
    });

    const total = resultado.length;
    const perPage = this.ultimaPaginacion.perPage || 5;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorDepartamentos = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatus(departamento: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${departamento.activo ? 'inactivar' : 'activar'} el departamento?`,
      'question',
      `${departamento.activo ? 'Inactivar' : 'Activar'} departamento`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.departamentos.cambiarStatusDepartamento(departamento.id_departaments).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado del departamento', 'error');
        }
      });
    });
  }

  public abrirModalRegistrarDepartamento(pkDepartamento: number): void {
    const data: any = {
      pkDepartamento: pkDepartamento
    };

    this.modal.abrirModalConComponente(RegistrarDepartamento, data, 'md-modal');
  }
}
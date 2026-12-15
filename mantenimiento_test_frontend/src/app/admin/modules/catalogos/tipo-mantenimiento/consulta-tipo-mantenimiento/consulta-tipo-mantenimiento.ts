import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { RegistrarTipoMantenimiento } from '../registrar-tipo-mantenimiento/registrar-tipo-mantenimiento';
import { TipoMantenimientoService } from '../../../../services/api/tipoMantenimiento/tipo-mantenimiento';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consulta-tipo-mantenimiento',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consulta-tipo-mantenimiento.html',
  styleUrl: './consulta-tipo-mantenimiento.css',
})
export class ConsultaTipoMantenimiento {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorTipoMantenimiento: any = null;

  protected kpis: any = { totalCategorias: 0, porcentajeNorma: 100, totalColores: 0, coloresList: '' };
  protected filtroEstado: string = 'todos';

  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private ch: ChangeDetectorRef,
    private messages: MessagesService,
    private tipoMantenimientos: TipoMantenimientoService
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.tipoMantenimientos.obtenerListatipoMantenimientos().toPromise();
      this.datosTabla = (respuesta.tipoMantenimientos || []).map((item: any) => ({
        ...item,
        activo: Number(item.active) === 1
      }));

      if (respuesta.kpis) {
        this.kpis = respuesta.kpis;
      }

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener información de Tipos de Mantenimiento', 'error');
      }
    } finally {
      if (evento.mostrarLoader && !this.cargaInicialCompleta) {
        this.cargaInicialCompleta = true;
        this.messages.cerrarMensajes();
      }
      this.ch.markForCheck();
    }
  }

  public setFiltroEstado(nuevoEstado: string): void {
    this.filtroEstado = nuevoEstado;
    this.ultimaPaginacion.page = 1;
    this.procesarYEmpaquetarDatos();
  }

  private procesarYEmpaquetarDatos(): void {
    const query = (this.ultimaPaginacion.search || '').toLowerCase().trim();

    const resultado = this.datosTabla.filter((item: any) => {
      const cumpleBusqueda = !query ||
        item.type_maintenances?.toLowerCase().includes(query) ||
        item.acronym?.toLowerCase().includes(query) ||
        item.color?.toLowerCase().includes(query);

      const cumpleEstatus =
        this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos' && item.activo) ||
        (this.filtroEstado === 'inactivos' && !item.activo);

      return cumpleBusqueda && cumpleEstatus;
    });

    const total = resultado.length;
    const perPage = this.ultimaPaginacion.perPage || 5;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorTipoMantenimiento = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatus(tipoMantenimiento: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${tipoMantenimiento.activo ? 'inactivar' : 'activar'} el tipo de mantenimiento?`,
      'question',
      `${tipoMantenimiento.activo ? 'Inactivar' : 'Activar'} tipo de mantenimiento`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.tipoMantenimientos.cambiarStatustipoMantenimiento(tipoMantenimiento.id_type_maintenances).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Ocurrió un error al cambiar el estado', 'error');
        }
      });
    });
  }

  public abrirModalRegistrotipoMantenimiento(pktipoMantenimiento: number): void {
    const data: any = { pktipoMantenimiento };
    this.modal.abrirModalConComponente(RegistrarTipoMantenimiento, data, 'md-modal');
  }
}
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { TipoOrdenService } from '../../../../services/api/tipoOrden/tipo-orden';
import { RegistrarTipoOrden } from '../registrar-tipo-orden/registrar-tipo-orden';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consulta-tipo-orden',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consulta-tipo-orden.html',
  styleUrl: './consulta-tipo-orden.css',
})
export class ConsultaTipoOrden {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorTipoOrden: any = null;

  protected filtroEstado: string = 'todos';
  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private ch: ChangeDetectorRef,
    private messages: MessagesService,
    private tipoOrdenes: TipoOrdenService
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.tipoOrdenes.obtenerListaTipoOrden().toPromise();
      this.datosTabla = (respuesta.tipoOrdenes || []).map((item: any) => ({
        ...item,
        activo: item.activo === true || item.activo === 1 || String(item.estado).toLowerCase() === 'activo'
      }));

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener información de Tipos de Orden', 'error');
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
        item.type_orders?.toLowerCase().includes(query) ||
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

    this.paginadorTipoOrden = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatus(tipoOrden: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${tipoOrden.activo ? 'inactivar' : 'activar'} el tipo de orden?`,
      'question',
      `${tipoOrden.activo ? 'Inactivar' : 'Activar'} tipo de orden`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.tipoOrdenes.cambiarStatusTipoOrden(tipoOrden.id_type_orders).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado del tipo de orden', 'error');
        }
      });
    });
  }

  public abrirModalRegistroTipoOrden(pktipoOrden: number): void {
    const data: any = { pktipoOrden };
    this.modal.abrirModalConComponente(RegistrarTipoOrden, data, 'md-modal');
  }
}
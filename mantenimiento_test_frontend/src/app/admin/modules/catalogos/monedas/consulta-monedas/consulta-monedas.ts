import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { Monedaservice } from '../../../../services/api/Monedas/monedas';
import { MessagesService } from '../../../../services/messages/messages';
import { RegistrarMonedas } from '../registrar-monedas/registrar-monedas';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consulta-monedas',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consulta-monedas.html',
  styleUrl: './consulta-monedas.css',
})
export class ConsultaMonedas {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorMonedas: any = null;

  protected filtroEstado: string = 'todos';
  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private monedas: Monedaservice,
    private messages: MessagesService,
    private ch: ChangeDetectorRef
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.monedas.obtenerListaMonedas().toPromise();
      this.datosTabla = (respuesta.monedas || []).map((item: any) => ({
        ...item,
        activo: item.active === 1 || item.active === true || String(item.estado).toLowerCase() === 'activo'
      }));

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener información de Monedas', 'error');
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
      const cumpleBusqueda = !query || (item.coin && item.coin.toLowerCase().includes(query));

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

    this.paginadorMonedas = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatus(moneda: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${moneda.activo ? 'inactivar' : 'activar'} la moneda?`,
      'question',
      `${moneda.activo ? 'Inactivar' : 'Activar'} moneda`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.monedas.cambiarStatusMoneda(moneda.id_coins).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado de la moneda', 'error');
        }
      });
    });
  }

  public abrirModalRegistrarMoneda(pkMoneda: number): void {
    const data: any = {
      pkMoneda: pkMoneda
    };

    this.modal.abrirModalConComponente(RegistrarMonedas, data, 'md-modal');
  }
}
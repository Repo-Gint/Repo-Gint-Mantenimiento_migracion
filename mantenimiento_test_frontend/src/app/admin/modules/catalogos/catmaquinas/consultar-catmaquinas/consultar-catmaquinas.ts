import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { RegistrarCatmaquina } from '../registrar-catmaquina/registrar-catmaquina';
import { CatmaquinasService } from '../../../../services/api/catmaquinas/catmaquinas';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consultar-catmaquinas',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consultar-catmaquinas.html',
  styleUrl: './consultar-catmaquinas.css',
})
export class ConsultarCatmaquinas {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorCatMaquinas: any = null;

  protected filtroEstatus: string = '';
  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private messages: MessagesService,
    private ch: ChangeDetectorRef,
    private catmaquinas: CatmaquinasService
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.catmaquinas.obtenerListaCatalogoMaquina().toPromise();
      
      this.datosTabla = (respuesta.maquinaCatalogos || []).map((item: any) => ({
        ...item,
        activo: Number(item.active) === 1
      }));

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener el catálogo de máquinas', 'error');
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

    const resultado = this.datosTabla.filter((item: any) => {
      const cumpleBusqueda = !query || 
        (item.cat_machines && item.cat_machines.toLowerCase().includes(query));

      const cumpleEstatus = this.filtroEstatus === '' || String(item.active) === String(this.filtroEstatus);

      return cumpleBusqueda && cumpleEstatus;
    });

    const total = resultado.length;
    const perPage = this.ultimaPaginacion.perPage || 5;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorCatMaquinas = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatusCatalogoMaquina(catmaquina: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${catmaquina.activo ? 'inactivar' : 'activar'} el catálogo de máquina?`,
      'question',
      `${catmaquina.activo ? 'Inactivar' : 'Activar'} catálogo`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.catmaquinas.cambiarStatusCatalogoMaquina(catmaquina.id_cat_machines).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado del catálogo', 'error');
        }
      });
    });
  }

  public abrirModalRegistroCatMaquina(pkCatalogoMaquina: number): void {
    const data: any = {
      pkCatalogoMaquina: pkCatalogoMaquina
    };

    this.modal.abrirModalConComponente(RegistrarCatmaquina, data, 'md-modal');
  }
}
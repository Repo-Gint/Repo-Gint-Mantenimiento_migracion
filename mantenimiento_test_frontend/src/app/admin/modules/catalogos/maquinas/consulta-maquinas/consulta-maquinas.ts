import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MaquinasService } from '../../../../services/api/maquinas/maquinas';
import { MessagesService } from '../../../../services/messages/messages';
import { RegistrarMaquinas } from '../registrar-maquinas/registrar-maquinas';
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';
import { SelectorFlipGlobal } from '../../../../components/selector-flip-global/selector-flip-global';

@Component({
  selector: 'app-consulta-maquinas',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal, SelectorFlipGlobal],
  standalone: true,
  templateUrl: './consulta-maquinas.html',
  styleUrl: './consulta-maquinas.css',
})
export class ConsultaMaquinas {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorMaquinas: any = null;

  protected filtroArea: string = '';
  protected filtroCatMaquina: string = '';
  protected filtroMarca: string = '';
  protected filtroEstatus: string = '';

  protected opcionesAreas: any[] = [];
  protected opcionesCatMaquinas: any[] = [];
  protected opcionesMarcas: any[] = [];

  protected metricas: any = {
    total_maquinaria: 0,
    activos: 0,
    demanda_kva: 0,
    peso_kg: 0
  };

  private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private maquinas: MaquinasService,
    private messages: MessagesService,
    private ch: ChangeDetectorRef
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await this.maquinas.obtenerListaMaquinas().toPromise();
      
      this.datosTabla = (respuesta.maquinas || []).map((maq: any) => ({
        ...maq,
        activo: Number(maq.active) === 1
      }));

      if (respuesta.filtros_recursos) {
        this.opcionesAreas = [
          { value: '', label: 'Todas las Áreas' },
          ...(respuesta.filtros_recursos.areas || []).map((a: any) => ({
            value: String(a.id_area),
            label: a.area
          }))
        ];

        this.opcionesCatMaquinas = [
          { value: '', label: 'Todas las Categorías' },
          ...(respuesta.filtros_recursos.cat_machines || []).map((c: any) => ({
            value: String(c.id_cat_machines),
            label: c.cat_machines
          }))
        ];

        this.opcionesMarcas = [
          { value: '', label: 'Todas las Marcas' },
          ...(respuesta.filtros_recursos.marcas || []).map((m: string) => ({
            value: m,
            label: m
          }))
        ];
      }

      if (respuesta.metricas) {
        this.metricas = respuesta.metricas;
      }

      this.procesarYEmpaquetarDatos();
    } catch (error) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        this.messages.mensajeGenerico('Error al obtener la maquinaria', 'error');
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

  public aplicarFiltros(): void {
    this.ultimaPaginacion.page = 1;
    this.procesarYEmpaquetarDatos();
  }

  private procesarYEmpaquetarDatos(): void {
    const query = (this.ultimaPaginacion.search || '').toLowerCase().trim();

    const resultado = this.datosTabla.filter((maq: any) => {
      const cumpleBusqueda = !query || 
        (maq.machines && maq.machines.toLowerCase().includes(query)) ||
        (maq.brand && maq.brand.toLowerCase().includes(query)) ||
        (maq.model && maq.model.toLowerCase().includes(query)) ||
        (maq.serial && maq.serial.toLowerCase().includes(query)) ||
        (maq.area && maq.area.toLowerCase().includes(query)) ||
        (maq.cat_machines && maq.cat_machines.toLowerCase().includes(query));

      const cumpleArea = !this.filtroArea || String(maq.id_area) === String(this.filtroArea);
      const cumpleCat = !this.filtroCatMaquina || String(maq.id_cat_machines) === String(this.filtroCatMaquina);
      const cumpleMarca = !this.filtroMarca || maq.brand === this.filtroMarca;
      const cumpleEstatus = this.filtroEstatus === '' || String(maq.active) === String(this.filtroEstatus);

      return cumpleBusqueda && cumpleArea && cumpleCat && cumpleMarca && cumpleEstatus;
    });

    const total = resultado.length;
    const perPage = this.ultimaPaginacion.perPage || 5;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorMaquinas = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  public cambiarStatus(maquina: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${maquina.activo ? 'inactivar' : 'activar'} la máquina?`,
      'question',
      `${maquina.activo ? 'Inactivar' : 'Activar'} máquina`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.maquinas.cambiarStatusMaquina(maquina.id_machines).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
        },
        error: () => {
          this.messages.mensajeGenerico('Error al cambiar el estado de la máquina', 'error');
        }
      });
    });
  }

  public abrirModalRegistroMaquina(pkMaquina: number): void {
    const data: any = { pkMaquina: pkMaquina };
    this.modal.abrirModalConComponente(RegistrarMaquinas, data, 'md-modal');
  }
}
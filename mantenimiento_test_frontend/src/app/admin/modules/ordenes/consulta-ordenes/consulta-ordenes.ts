import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../services/modal/modal';
import { MessagesService } from '../../../services/messages/messages';
import { OrdenesService } from '../../../services/api/ordenes/ordenes';
import { UsuariosService } from '../../../services/api/usuarios/usuarios';
import { RegistrarOrden } from '../registrar-orden/registrar-orden';
import { Router } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import gsap from 'gsap';

declare var bootstrap: any;

@Component({
  selector: 'app-consulta-ordenes',
  imports: [CommonModule, FormsModule, FullCalendarModule],
  standalone: true,
  templateUrl: './consulta-ordenes.html',
  styleUrl: './consulta-ordenes.css',
})
export class ConsultaOrdenes implements OnInit, OnDestroy {
  @ViewChild('btnCamion') btnCamion!: ElementRef;

  protected datosTabla: any = [];
  private intervalo: any;

  protected listaAreas:      any[] = [];
  protected listaTiposOrden: any[] = [];
  protected listaStatus:     any[] = [];

  protected id_area:       any = 0;
  protected id_tipo_orden: any = 0;
  protected id_status:     any = '';

  protected esAdminOTecnico: boolean = false;
  protected puedeEditar:     boolean = false;
  protected puedeCancelar:   boolean = false;
  protected puedeEliminar:   boolean = false;

  protected textoBusqueda:  string = '';
  protected paginaActual:   number = 1;
  protected itemsPorPagina: number = 5;

  protected calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    locale: esLocale,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,listWeek'
    },
    buttonText: {
      today: 'Hoy',
      month: 'Mes',
      week: 'Semana',
      list: 'Lista'
    },
    height: 'auto',
    navLinks: true,
    editable: false,
    dayMaxEvents: true,
    events: [],
    eventClick: (info: EventClickArg) => this.manejarClicEventoCalendario(info)
  };

  constructor(
    private modal: ModalService,
    private messages: MessagesService,
    private ch: ChangeDetectorRef,
    private ordenes: OrdenesService,
    private usuarios: UsuariosService,
    private router: Router,
  ) {}

  async ngOnInit(): Promise<any> {
    this.messages.mensajeEsperar();
    await this.verificarPermisosUsuario();
    await this.obtenerCatalogosFiltros();
    await this.obtenerStatusOrdenes();

    if (this.id_status !== '') {
      await this.ObtenerListaGeneralOrdenes();
    }

    this.messages.cerrarMensajes();
    this.repetitiveInstruction();
  }

  ngOnDestroy(): void {
    if (this.intervalo) {
      clearInterval(this.intervalo);
    }
  }

  get esVistaSinMaquina(): boolean {
    return Number(this.id_tipo_orden) === 3;
  }

  get esVistaCalendarioPreventivo(): boolean {
    return this.esAdminOTecnico && Number(this.id_tipo_orden) === 7;
  }

  private actualizarEventosCalendario(): void {
    if (!this.esVistaCalendarioPreventivo) return;

    const eventos = (this.ordenesFiltradas || []).map((orden: any) => {
      const fechaEvento = orden.delivery_date || orden.start_date || orden.created_at;
      const tieneFechaEntrega = Boolean(orden.delivery_date);
      const areaTexto = orden.area && orden.area !== 'Mantenimiento General' ? ` [${orden.area}]` : '';
      const maquinaTexto = orden.machines && orden.machines !== 'N/A' ? ` - ${orden.machines}` : '';

      return {
        id: String(orden.id_order),
        title: `${orden.folio}${areaTexto}${maquinaTexto} (${orden.Name || 'Solicitante'})`,
        start: fechaEvento,
        allDay: true,
        backgroundColor: tieneFechaEntrega ? '#198754' : '#fd7e14',
        borderColor: tieneFechaEntrega ? '#198754' : '#fd7e14',
        textColor: '#ffffff',
        extendedProps: {
          id_order: orden.id_order,
          tieneFechaEntrega
        }
      };
    });

    this.calendarOptions = {
      ...this.calendarOptions,
      events: eventos
    };
  }

  private manejarClicEventoCalendario(info: EventClickArg): void {
    const idOrder = Number(info.event.extendedProps?.['id_order'] || info.event.id);
    if (idOrder) {
      this.abrirModalRegistrarOrdenes(idOrder);
    }
  }

  private async verificarPermisosUsuario(): Promise<void> {
    try {
      const respuesta: any = await this.usuarios.obtenerPermisosUsuarioActual().toPromise();
      const permisos: string[] = respuesta?.permisos || [];
      const rolUsuario = Number(respuesta?.id_rol_users || 1);

      this.esAdminOTecnico = (rolUsuario === 2 || rolUsuario === 3);
      this.puedeEditar     = this.esAdminOTecnico || permisos.includes('editar_orden');
      this.puedeCancelar   = this.esAdminOTecnico || permisos.includes('cancelar_orden');
      this.puedeEliminar   = this.esAdminOTecnico || permisos.includes('eliminar_orden');
    } catch (error) {
      this.esAdminOTecnico = false;
      this.puedeEditar     = false;
      this.puedeCancelar   = false;
      this.puedeEliminar   = false;
    }
  }

  private repetitiveInstruction(): void {
    this.intervalo = setInterval(() => {
      if (this.id_status === '') {
        this.datosTabla = [];
        return;
      }

      if (navigator.onLine) this.ObtenerListaGeneralOrdenes();
    }, 10000);
  }

  private async obtenerStatusOrdenes(): Promise<any> {
    return this.ordenes.obtenerStatusOrdenes().toPromise().then(
      respuesta => {
        this.listaStatus = respuesta.ordenes || [];
        if (this.listaStatus.length > 0 && this.id_status === '') {
          this.id_status = this.listaStatus[0].id_status_order;
        }
        this.ch.markForCheck();
      }
    );
  }

  private async obtenerCatalogosFiltros(): Promise<any> {
    return this.ordenes.obtenerRecursosRegistroOrden().toPromise().then(
      (respuesta: any) => {
        const recursos = respuesta?.recursos || respuesta;
        this.listaAreas      = Array.isArray(recursos?.listaareas) ? recursos.listaareas : [];
        this.listaTiposOrden = Array.isArray(recursos?.listatipoorden) ? recursos.listatipoorden : [];
        this.ch.markForCheck();
      }
    );
  }

  protected async busquedaFiltros(): Promise<any> {
    clearInterval(this.intervalo);

    if (this.id_status === '') return;

    this.paginaActual = 1;
    this.messages.mensajeEsperar();
    await this.ObtenerListaGeneralOrdenes().then(() => {
      this.messages.cerrarMensajes();
      this.repetitiveInstruction();
    });
  }

  protected async ObtenerListaGeneralOrdenes(): Promise<any> {
    const data = {
      pkArea:      Number(this.id_area) || 0,
      pkTipoOrden: Number(this.id_tipo_orden) || 0,
      pkStatus:    this.id_status
    };

    return this.ordenes.ObtenerListaGeneralOrdenes(data).toPromise()
      .then((respuesta: any) => {
        this.datosTabla = respuesta?.ordenes ?? [];
        this.actualizarEventosCalendario();
        this.ch.markForCheck();
      })
      .catch(error => {
        console.error('Error al obtener órdenes:', error);
      });
  }

  protected onBuscarInput(): void {
    this.paginaActual = 1;
    this.actualizarEventosCalendario();
  }

  protected limpiarBusqueda(): void {
    this.textoBusqueda = '';
    this.actualizarEventosCalendario();
  }

  protected eliminarOrden(id_order: number): void {
    if (!this.puedeEliminar) {
      this.messages.mensajeGenerico(
        'No tienes permisos para eliminar órdenes. Contacta al administrador.',
        'error',
        'Acceso denegado'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de que desea eliminar permanentemente esta orden? Esta acción no se puede deshacer.',
      'warning',
      'Eliminar orden'
    ).then(res => {
      if (!res.isConfirmed) return;

      const btnDeleteElem = document.getElementById(`btnDelete_${id_order}`);
      if (btnDeleteElem) {
        btnDeleteElem.setAttribute('data-running', 'true');
      }

      setTimeout(() => {
        this.messages.mensajeEsperar();

        this.ordenes.eliminarOrden(id_order).subscribe({
          next: (respuesta: any) => {
            this.messages.mensajeGenerico(
              respuesta.mensaje || 'Orden eliminada con éxito',
              'success',
              'Eliminado'
            );
            this.ObtenerListaGeneralOrdenes();
          },
          error: (error) => {
            if (btnDeleteElem) {
              btnDeleteElem.setAttribute('data-running', 'false');
            }
            this.messages.mensajeGenerico(
              error?.error?.mensaje || 'Ocurrió un error al eliminar la orden.',
              'error'
            );
          }
        });
      }, 2000);
    });
  }

  public descargarPdf(idOrder: number): void {
    if (!idOrder) return;

    const modalElem = document.getElementById('modalDescargaPdf');
    if (!modalElem) return;

    const bootstrapObj = (window as any).bootstrap || bootstrap;
    const modalInstance = new bootstrapObj.Modal(modalElem, { backdrop: 'static', keyboard: false });
    modalInstance.show();

    const button = this.btnCamion?.nativeElement;

    if (button) {
      gsap.killTweensOf(button);
      button.classList.remove('done', 'animating');

      gsap.set(button, {
        '--rotate': '0deg',
        '--y': '0px',
        '--default-o': 1,
        '--success-o': 0,
        '--success-offset': '16px',
        '--truck-base-x': '-186px',
        '--box-x': '0px',
        '--box-y': '0px',
        '--box-r': '0deg',
        '--light-opacity': 1
      });

      button.classList.add('animating');

      gsap.to(button, {
        '--rotate': '-90deg',
        '--y': '25px',
        '--default-o': 0,
        duration: 0.4,
        ease: 'power1.out'
      });

      gsap.to(button, {
        keyframes: [
          { '--truck-base-x': '-4px', duration: 1.2, ease: 'power1.inOut' },
          { '--truck-base-x': '0px', duration: 0.5 },
          {
            '--truck-base-x': '60px',
            '--box-x': '-60px',
            duration: 1.4,
            ease: 'power1.inOut',
            onStart() {
              setTimeout(() => {
                gsap.to(button, {
                  keyframes: [
                    { '--box-y': '10px', '--box-r': '-8deg', duration: 0.4 },
                    { '--box-r': '0deg', duration: 0.4 }
                  ]
                });
              }, 300);
            }
          },
          { '--truck-base-x': '56px', '--box-x': '-56px', duration: 0.6 },
          { '--truck-base-x': '180px', '--box-x': '68px', duration: 1.5, ease: 'power1.in' },
          { '--light-opacity': 0, duration: 0.4 }
        ],
        onComplete: () => {
          button.classList.add('done');
          button.classList.remove('animating');

          gsap.to(button, {
            keyframes: [
              { '--rotate': '0deg', '--y': '0px', duration: 0.4 },
              { '--success-offset': '0px', '--success-o': 1, duration: 0.3 }
            ],
            onComplete: () => {
              this.ordenes.descargarPdfOrden(idOrder).subscribe({
                next: (blob: Blob) => {
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `Reporte_ORD-${idOrder}.pdf`;
                  a.click();
                  window.URL.revokeObjectURL(url);

                  setTimeout(() => {
                    modalInstance.hide();
                  }, 400);
                },
                error: (error) => {
                  console.error('Error al descargar el PDF:', error);
                  modalInstance.hide();
                  this.messages.mensajeGenerico(
                    'Ocurrió un error al intentar generar el PDF.',
                    'error',
                    'Error PDF'
                  );
                }
              });
            }
          });
        }
      });
    }
  }

  getStatusIcon(status: string): string {
    switch (status?.toLowerCase()) {
      case 'pendiente':
      case 'abierto':
        return 'bi-hourglass-split text-warning';
      case 'en proceso':
        return 'bi-gear-fill text-primary';
      case 'terminado':
      case 'finalizado':
        return 'bi-check-circle-fill text-success';
      case 'cancelado':
        return 'bi-x-circle-fill text-danger';
      default:
        return 'bi-question-circle text-muted';
    }
  }

  getStatusNombre(id: any): string {
    const s = this.listaStatus?.find(x => x.id_status_order == id);
    return s ? s.status : '';
  }

  getAreaNombre(id: any): string {
    if (Number(id) === 0 || id === '' || id === null || id === undefined) return 'Todas las áreas';
    const a = this.listaAreas?.find(x => Number(x.id_area) === Number(id));
    return a ? a.area : '';
  }

  getTipoOrdenNombre(id: any): string {
    if (Number(id) === 0 || id === '' || id === null || id === undefined) return 'Todos los tipos';
    const t = this.listaTiposOrden?.find(x => Number(x.id_type_orders) === Number(id));
    return t ? t.type_orders : '';
  }

  public abrirModalRegistrarOrdenes(pkOrden: number | null = null): void {
    if (!this.puedeEditar) {
      this.messages.mensajeGenerico(
        'No tienes el permiso del administrador, contacta al administrador para que te lo autorice.',
        'error',
        'Acceso denegado'
      );
      return;
    }

    if (pkOrden !== null && (!pkOrden || String(pkOrden) === 'undefined')) {
      console.warn('Se intentó abrir el modal con un ID de orden inválido.');
      return;
    }

    const data: any = {
      pkOrden: pkOrden
    };

    this.modal.abrirModalConComponente(RegistrarOrden, data, 'lg-modal');
  }

  public abrirChatOrden(pkOrden: number): void {
    if (!pkOrden || String(pkOrden) === 'undefined') {
      console.warn('Se intentó abrir el chat con un ID de orden inválido.');
      return;
    }

    this.router.navigate(['/chat-ordenes', pkOrden]);
  }

  get ordenesFiltradas() {
    if (!this.textoBusqueda || this.textoBusqueda.trim() === '') {
      return this.datosTabla;
    }
    const query = this.textoBusqueda.toLowerCase();
    return this.datosTabla.filter((orden: any) =>
      (orden.folio && orden.folio.toLowerCase().includes(query)) ||
      (orden.machines && orden.machines.toLowerCase().includes(query)) ||
      (orden.Departament_ES && orden.Departament_ES.toLowerCase().includes(query)) ||
      (orden.area && orden.area.toLowerCase().includes(query)) ||
      (orden.Name && orden.Name.toLowerCase().includes(query)) ||
      (orden.type_maintenances && orden.type_maintenances.toLowerCase().includes(query)) ||
      (orden.type_orders && orden.type_orders.toLowerCase().includes(query)) ||
      (orden.priority && orden.priority.toLowerCase().includes(query)) ||
      (orden.status && orden.status.toLowerCase().includes(query))
    );
  }

  get ordenesPaginadas() {
    const inicio = (this.paginaActual - 1) * this.itemsPorPagina;
    return this.ordenesFiltradas.slice(inicio, inicio + this.itemsPorPagina);
  }

  get totalPaginas(): number {
    return Math.ceil(this.ordenesFiltradas.length / this.itemsPorPagina) || 1;
  }

  protected cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas) return;
    this.paginaActual = pagina;
    this.ch.markForCheck();
  }
}
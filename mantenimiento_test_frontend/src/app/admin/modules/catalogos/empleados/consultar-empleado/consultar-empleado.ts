import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { EmpleadosService } from '../../../../services/api/empleados/empleados';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';
import { RegistrarEmpleado } from '../registrar-empleado/registrar-empleado';

@Component({
  selector: 'app-consultar-empleado',
  imports: [CommonModule, FormsModule],
  standalone: true,
  templateUrl: './consultar-empleado.html',
  styleUrl: './consultar-empleado.css',
})
export class ConsultarEmpleado implements OnInit, OnDestroy {
  protected datosTabla:         any[] = [];
  protected datosPaginados:     any[] = [];
  protected listaDepartamentos: any[] = [];

  protected textoBusqueda:      string = '';
  protected filtroEstado:       string = 'todos';
  protected filtroDepartamento: string = '';
  private intervalo:            any;

  public paginaActual:          number = 1;
  public elementosPorPagina:    number = 30;
  public totalPaginas:          number = 1;
  public paginas:               number[] = [];

  constructor (
    private modal:         ModalService,
    private ch:            ChangeDetectorRef,
    private messages:      MessagesService,
    private empleados:     EmpleadosService,
    private departamentos: DepartamentosService
  ) {}

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    await Promise.all([
      this.obtenerListaDepartamentos(),
      this.obtenerListaEmpleados()
    ]);

    this.repetitiveInstruction();
    this.messages.cerrarMensajes();
  }

  private repetitiveInstruction(): void {
    this.intervalo = setInterval(() => {
      this.obtenerListaEmpleados(false);
    }, 1000);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const inputSearch = document.getElementById('inputBusquedaGlobal') as HTMLInputElement;
      if (inputSearch) inputSearch.focus();
    }
  }

  public async obtenerListaDepartamentos(): Promise<void> {
    return this.departamentos.obtenerListaDepartamentos().toPromise().then(
      respuesta => {
        this.listaDepartamentos = respuesta.departaments || [];
        this.ch.markForCheck();
      }
    );
  }

  public async obtenerListaEmpleados(mostrarLoader: boolean = true): Promise<void> {
    const filtros = {
      id_departament: this.filtroDepartamento,
      estado:         this.filtroEstado,
      busqueda:       this.textoBusqueda.trim()
    };

    return this.empleados.obtenerListaEmpleados(filtros).toPromise().then(
      respuesta => {
        this.datosTabla = respuesta.empleados || [];
        this.actualizarPaginacion();
        this.ch.markForCheck();
      }, error => {
        if (mostrarLoader) this.messages.mensajeGenerico('error', 'error');
      }
    );
  }

  public async aplicarFiltrosBackend(): Promise<void> {
    this.paginaActual = 1;
    await this.obtenerListaEmpleados(false);
  }

  public async setFiltroEstado(nuevoEstado: string): Promise<void> {
    this.filtroEstado = nuevoEstado;
    await this.aplicarFiltrosBackend();
  }

  public actualizarPaginacion(): void {
    this.totalPaginas = Math.ceil(this.datosTabla.length / this.elementosPorPagina) || 1;
    if (this.paginaActual > this.totalPaginas) {
      this.paginaActual = 1;
    }

    const rango = 2;
    const inicioPag = Math.max(1, this.paginaActual - rango);
    const finPag    = Math.min(this.totalPaginas, this.paginaActual + rango);
    this.paginas    = Array.from({ length: finPag - inicioPag + 1 }, (_, i) => inicioPag + i);

    const inicio = (this.paginaActual - 1) * this.elementosPorPagina;
    const fin    = inicio + this.elementosPorPagina;
    this.datosPaginados = this.datosTabla.slice(inicio, fin);
  }

  public cambiarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas && pagina !== this.paginaActual) {
      this.messages.mensajeEsperar();
      this.paginaActual = pagina;
      this.actualizarPaginacion();
      
      setTimeout(() => {
        this.messages.cerrarMensajes();
        this.ch.markForCheck();
      }, 200);
    }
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

      this.empleados.cambiarStatusEmpleado(empleado.id_employee).subscribe(
        respuesta => {
          this.obtenerListaEmpleados(false).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        }, error => {
          this.messages.mensajeGenerico('error', 'error');
        }
      );
    });
  }

  public abrirModalRegistroEmpleado(pkEmpleado: number): void {
    const data: any = {
      pkEmpleado: pkEmpleado
    };

    this.modal.abrirModalConComponente(RegistrarEmpleado, data, 'md-modal');
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalo);
  }
}
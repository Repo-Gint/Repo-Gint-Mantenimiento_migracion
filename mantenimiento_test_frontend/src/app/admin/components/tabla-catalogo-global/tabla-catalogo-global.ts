import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { BuscadorGlobal } from '../buscador-global/buscador-global';
import { PaginadorTabla } from '../paginador-tabla/paginador-tabla';
import { MessagesService } from '../../services/messages/messages';

export interface Paginacion {
  page: number;
  perPage: number;
  search: string;
}

@Component({
  selector: 'app-tabla-catalogo-global',
  standalone: true,
  imports: [CommonModule, BuscadorGlobal, PaginadorTabla],
  templateUrl: './tabla-catalogo-global.html',
  styleUrl: './tabla-catalogo-global.css',
})
export class TablaCatalogoGlobal implements OnInit, OnDestroy {
  @Input() titulo: string = '';
  @Input() icono: string = 'bi-folder-fill';
  @Input() moduloPadre: string = 'Catálogos';
  @Input() subtitulo: string = '';
  @Input() placeholderBusqueda: string = 'Escribe para buscar... [CTRL + K]';
  @Input() mensajeVacio: string = 'No se encontraron registros';
  @Input() totalColumnas: number = 3;
  @Input() elementosPorPagina: number = 5;
  @Input() imagenBanner: string = '';

  // Recibe el objeto paginador directo de Laravel (respuesta.estudios, respuesta.paises, etc.)
  @Input() set paginador(data: any) {
    if (!data) return;
    this.datosPaginados = data.data || [];
    this.paginaActual   = data.current_page || 1;
    this.totalPaginas   = data.last_page || 1;
    this.totalRegistros = data.total || 0;
    this.datosPaginadosChange.emit(this.datosPaginados);
    this.ch.markForCheck();
  }

  @Input() datosPaginados: any[] = [];
  @Output() datosPaginadosChange = new EventEmitter<any[]>();

  @Output() consultar = new EventEmitter<{ paginacion: Paginacion; mostrarLoader: boolean }>();

  public textoBusqueda: string = '';
  public paginaActual: number = 1;
  public totalPaginas: number = 1;
  public totalRegistros: number = 0;
  private intervalo: any;

  constructor(
    private messages: MessagesService,
    private ch:       ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.emitirConsulta(true);
    this.intervalo = setInterval(() => {
      this.emitirConsulta(false);
    }, 1000);
  }

  public aplicarFiltros(): void {
    this.paginaActual = 1;
    this.emitirConsulta(false);
  }

  public cambiarPagina(pagina: number): void {
    this.messages.mensajeEsperar();
    this.paginaActual = pagina;
    this.emitirConsulta(false);
    setTimeout(() => {
      this.messages.cerrarMensajes();
      this.ch.markForCheck();
    }, 200);
  }

  public refrescar(): void {
    this.emitirConsulta(false);
  }

  private emitirConsulta(mostrarLoader: boolean): void {
    this.consultar.emit({
      paginacion: {
        page:    this.paginaActual,
        perPage: this.elementosPorPagina,
        search:  this.textoBusqueda.trim()
      },
      mostrarLoader
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalo);
  }
}
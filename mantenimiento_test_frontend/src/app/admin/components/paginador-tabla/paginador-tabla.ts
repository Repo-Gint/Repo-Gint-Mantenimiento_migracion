import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

@Component({
  selector: 'app-paginador-tabla',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paginador-tabla.html',
  styleUrl: './paginador-tabla.css',
})
export class PaginadorTabla implements OnChanges {
  @Input() paginaActual: number = 1;
  @Input() totalPaginas: number = 1;
  @Input() totalRegistros: number = 0;
  @Input() registrosMostrados: number = 0;

  @Output() cambioPagina = new EventEmitter<number>();

  public paginas: number[] = [];

  ngOnChanges(): void {
    this.paginas = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  public seleccionarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas && pagina !== this.paginaActual) {
      this.cambioPagina.emit(pagina);
    }
  }
}
import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-buscador-global',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './buscador-global.html',
  styleUrl: './buscador-global.css',
})
export class BuscadorGlobal {
  @Input() placeholder: string = 'Escribe para buscar... [CTRL + K]';
  @Input() valor: string = '';

  @Output() valorChange = new EventEmitter<string>();
  @Output() buscar = new EventEmitter<string>();

  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.inputBusqueda?.nativeElement.focus();
    }
  }

  public onBuscar(): void {
    this.valorChange.emit(this.valor);
    this.buscar.emit(this.valor);
  }
}
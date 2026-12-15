import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, forwardRef, HostListener, Input, Output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-selector-flip-global',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './selector-flip-global.html',
  styleUrl: './selector-flip-global.css',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectorFlipGlobal),
      multi: true
    }
  ]
})
export class SelectorFlipGlobal implements ControlValueAccessor {
  @Input() label: string = 'Seleccionar';
  @Input() icono: string = 'bi-tag-fill';
  @Input() opciones: any[] = [];
  @Input() campoValor: string = 'id';
  @Input() campoTexto: string = 'nombre';
  @Input() campoTextoSecundario: string = ''; // Ej. Apellido paterno
  @Input() bloqueado: boolean = false;
  @Input() multiple: boolean = false;          // true = checklist múltiple, false = selección única
  @Input() invalido: boolean = false;
  @Input() valido: boolean = false;

  @Output() seleccionCambio = new EventEmitter<any>();

  public valorActual: any = '';
  public abierto: boolean = false;

  private onChange: (val: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private elementRef: ElementRef) {}

  writeValue(value: any): void {
    if (this.multiple) {
      this.valorActual = Array.isArray(value) ? [...value] : [];
    } else {
      this.valorActual = value ?? '';
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.bloqueado = isDisabled;
  }

  public toggleMenu(): void {
    if (this.bloqueado) return;
    this.abierto = !this.abierto;
    if (!this.abierto) {
      this.onTouched();
    }
  }

  public seleccionar(valor: any): void {
    if (this.bloqueado) return;

    if (this.multiple) {
      const lista = Array.isArray(this.valorActual) ? [...this.valorActual] : [];
      const index = lista.findIndex(v => String(v) === String(valor));

      if (index > -1) {
        lista.splice(index, 1);
      } else {
        lista.push(valor);
      }

      this.valorActual = lista;
      this.onChange(this.valorActual);
      this.onTouched();
      this.seleccionCambio.emit(this.valorActual);
      // En modo checklist múltiple dejamos el menú abierto para seguir marcando
    } else {
      this.valorActual = valor;
      this.onChange(valor);
      this.onTouched();
      this.seleccionCambio.emit(valor);

      // Pequeño delay opcional o cierre inmediato manteniendo la animación visible
      setTimeout(() => {
        this.abierto = false;
      }, 280);
    }
  }

  public esSeleccionado(valor: any): boolean {
    if (this.multiple) {
      return Array.isArray(this.valorActual) && this.valorActual.some(v => String(v) === String(valor));
    }
    if (this.valorActual === '' || this.valorActual === null || this.valorActual === undefined) return false;
    return String(this.valorActual) === String(valor);
  }

  get textoSeleccionado(): string {
    if (!this.opciones?.length) return '';

    if (this.multiple) {
      if (!Array.isArray(this.valorActual) || this.valorActual.length === 0) return '';
      const nombres = this.opciones
        .filter(item => this.valorActual.some((v: any) => String(v) === String(item[this.campoValor])))
        .map(item => this.obtenerTextoOpcion(item));
      return nombres.join(', ');
    }

    if (this.valorActual === '' || this.valorActual === null || this.valorActual === undefined) return '';
    const encontrado = this.opciones.find(item => String(item[this.campoValor]) === String(this.valorActual));
    return encontrado ? this.obtenerTextoOpcion(encontrado) : '';
  }

  public obtenerTextoOpcion(item: any): string {
    const principal = item[this.campoTexto] || item['Name'] || item['name'] || '';
    const secundario = this.campoTextoSecundario ? (item[this.campoTextoSecundario] || '') : '';
    return `${principal} ${secundario}`.trim();
  }

  @HostListener('document:click', ['$event'])
  public cerrarAlClicFuera(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      if (this.abierto) {
        this.abierto = false;
        this.onTouched();
      }
    }
  }
}
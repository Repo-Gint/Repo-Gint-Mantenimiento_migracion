import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ModalService } from '../../services/modal/modal';
import { MessagesService } from '../../services/messages/messages';

@Component({
  selector: 'app-modal-formulario-global',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal-formulario-global.html',
  styleUrl: './modal-formulario-global.css',
})
export class ModalFormularioGlobal {
  private modal = inject(ModalService);
  private messages = inject(MessagesService);

  @Input() tituloEntidad: string = 'Registro';
  @Input() moduloPadre: string = 'Módulo';
  @Input() icono: string = 'bi-journal-plus';
  @Input() pkRegistro: any = null;
  @Input() formGroup!: FormGroup;
  @Input() mostrarAcciones: boolean = true;

  // --- NUEVOS INPUTS OPCIONALES PARA BARRA DE CONTEXTO EN VIVO ---
  @Input() mostrarBannerContexto: boolean = false;
  @Input() etiquetaFolio: string = 'FOLIO';
  @Input() valorFolio: string = '';
  @Input() tituloContexto: string = '';
  @Input() subtituloContexto: string = '';
  @Input() badgeContexto: string = '';
  @Input() estadoChipTexto: string = '';
  @Input() estadoChipClase: 'alta' | 'media' | 'baja' | '' = '';

  @Output() registrar = new EventEmitter<void>();
  @Output() actualizar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  get esEdicion(): boolean {
    return this.pkRegistro !== null && this.pkRegistro !== undefined;
  }

  get hayCambios(): boolean {
    return Boolean(this.formGroup?.dirty);
  }

  public onCerrar(): void {
    if (!this.hayCambios) {
      this.cerrar.emit();
      this.modal.cerrarModal();
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de cerrar sin guardar cambios?',
      'question',
      'Cancelar registro'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.cerrar.emit();
      this.modal.cerrarModal();
    });
  }
}
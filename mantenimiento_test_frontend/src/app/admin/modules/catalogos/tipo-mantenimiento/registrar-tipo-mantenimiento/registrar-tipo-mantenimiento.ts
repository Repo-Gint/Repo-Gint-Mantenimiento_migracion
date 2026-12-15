import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { TipoMantenimientoService } from '../../../../services/api/tipoMantenimiento/tipo-mantenimiento';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-tipo-mantenimiento',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
  standalone: true,
  templateUrl: './registrar-tipo-mantenimiento.html',
  styleUrl: './registrar-tipo-mantenimiento.css',
})
export class RegistrarTipoMantenimiento extends BaseFormModal implements OnInit {
  @Input() pktipoMantenimiento: any = null;

  protected form!: FormGroup;
  protected etiquetasCampos: { [key: string]: string } = {
    type_maintenances: 'Tipo de Mantenimiento',
    color: 'Color',
    acronym: 'Abreviatura'
  };

  constructor(
    private ch: ChangeDetectorRef,
    private fb: FormBuilder,
    private messages: MessagesService,
    private tipoMantenimientos: TipoMantenimientoService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormtipoMantenimiento();

    if (this.pktipoMantenimiento != null) {
      await this.obtenerDetalletipoMantenimiento(this.pktipoMantenimiento);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormtipoMantenimiento(): void {
    this.form = this.fb.group({
      type_maintenances: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+$')]],
      color:             [null, [Validators.required, Validators.pattern('^#([A-Fa-f0-9]{6})$')]],
      acronym:           [null, [Validators.required, Validators.maxLength(5), Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ-]+$')]],
    });
  }

  protected seleccionarColor(colorHex: string): void {
    this.form.get('color')?.setValue(colorHex.toUpperCase());
    this.form.get('color')?.markAsTouched();
    this.form.get('color')?.markAsDirty();
  }

  public async obtenerDetalletipoMantenimiento(pktipoMantenimiento: number): Promise<void> {
    const respuesta: any = await this.tipoMantenimientos.obtenerDetalletipoMantenimiento(pktipoMantenimiento).toPromise();
    const tipoMantenimiento = respuesta.tipoMantenimiento;

    this.form.patchValue({
      type_maintenances: tipoMantenimiento.type_maintenances,
      color:             tipoMantenimiento.color,
      acronym:           tipoMantenimiento.acronym
    });
  }

  protected registrarTipoMantenimiento(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.messages.mensajeGenerico(
        `Por favor verifica los siguientes campos: ${this.obtenerCamposInvalidosTexto()}.`,
        'info',
        'Campos incompletos o incorrectos'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de continuar con el registro del tipo de mantenimiento?',
      'question',
      'Registrar tipo de mantenimiento'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.tipoMantenimientos.registrarTipoMantenimiento(this.form.value).toPromise().then(
        respuesta => {
          this.pktipoMantenimiento = respuesta.pktipoMantenimiento;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalletipoMantenimiento(respuesta.pktipoMantenimiento).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar el tipo de mantenimiento', 'error')
      );
    });
  }

  protected actualizartipoMantenimiento(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.messages.mensajeGenerico(
        `Por favor verifica los siguientes campos: ${this.obtenerCamposInvalidosTexto()}.`,
        'info',
        'Campos incompletos o incorrectos'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de continuar con la actualización del tipo de mantenimiento?',
      'question',
      'Actualizar tipo de mantenimiento'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const data = {
        pktipoMantenimiento: this.pktipoMantenimiento,
        tipoMantenimiento: this.form.value
      };

      this.tipoMantenimientos.actualizartipoMantenimiento(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalletipoMantenimiento(this.pktipoMantenimiento).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el tipo de mantenimiento', 'error')
      );
    });
  }
}
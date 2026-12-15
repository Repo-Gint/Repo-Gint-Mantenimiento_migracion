import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { TipoOrdenService } from '../../../../services/api/tipoOrden/tipo-orden';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-tipo-orden',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
  standalone: true,
  templateUrl: './registrar-tipo-orden.html',
  styleUrl: './registrar-tipo-orden.css',
})
export class RegistrarTipoOrden extends BaseFormModal implements OnInit {
  @Input() pktipoOrden: any = null;

  protected form!: FormGroup;
  protected etiquetasCampos: { [key: string]: string } = {
    type_orders: 'Tipo de Orden',
    color: 'Color'
  };

  constructor(
    private ch: ChangeDetectorRef,
    private fb: FormBuilder,
    private messages: MessagesService,
    private tipoOrdenes: TipoOrdenService
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormtipoOrdenes();

    if (this.pktipoOrden != null) {
      await this.obtenerDetalleTipoOrden(this.pktipoOrden);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormtipoOrdenes(): void {
    this.form = this.fb.group({
      type_orders: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+$')]],
      color:       [null, [Validators.required, Validators.pattern('^#([A-Fa-f0-9]{6})$')]],
    });
  }

  protected seleccionarColor(colorHex: string): void {
    this.form.get('color')?.setValue(colorHex.toUpperCase());
    this.form.get('color')?.markAsTouched();
    this.form.get('color')?.markAsDirty();
  }

  public async obtenerDetalleTipoOrden(pktipoOrden: number): Promise<void> {
    const respuesta: any = await this.tipoOrdenes.obtenerDetalleTipoOrden(pktipoOrden).toPromise();
    const tipoOrden = respuesta.tipoOrdenes;

    this.form.patchValue({
      type_orders: tipoOrden.type_orders,
      color:       tipoOrden.color
    });
  }

  protected registrarTipoOrden(): void {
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
      '¿Está seguro de continuar con el registro del tipo de orden?',
      'question',
      'Registrar tipo de orden'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.tipoOrdenes.registrarTipoOrden(this.form.value).toPromise().then(
        respuesta => {
          this.pktipoOrden = respuesta.pktipoOrden;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalleTipoOrden(respuesta.pktipoOrden).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar el tipo de orden', 'error')
      );
    });
  }

  protected actualizarTipoOrden(): void {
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
      '¿Está seguro de continuar con la actualización del Tipo de Orden?',
      'question',
      'Actualizar Tipo de Orden'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const data = {
        pktipoOrden: this.pktipoOrden,
        tipoOrden: this.form.value
      };

      this.tipoOrdenes.actualizarTipoOrden(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleTipoOrden(this.pktipoOrden).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el tipo de orden', 'error')
      );
    });
  }
}
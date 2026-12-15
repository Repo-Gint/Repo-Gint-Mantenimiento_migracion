import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { Monedaservice } from '../../../../services/api/Monedas/monedas';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-monedas',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
  standalone: true,
  templateUrl: './registrar-monedas.html',
  styleUrl: './registrar-monedas.css',
})
export class RegistrarMonedas extends BaseFormModal implements OnInit {
  @Input() pkMoneda: any = null;

  protected form!: FormGroup;
  protected etiquetasCampos: { [key: string]: string } = {
    coin: 'Moneda'
  };

  constructor(
    private ch:       ChangeDetectorRef,
    private fb:       FormBuilder,
    private messages: MessagesService,
    private monedas:  Monedaservice
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormMonedas();

    if (this.pkMoneda != null) {
      await this.obtenerDetalleMoneda(this.pkMoneda);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormMonedas(): void {
    this.form = this.fb.group({
      coin: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+$')]],
    });
  }

  public async obtenerDetalleMoneda(pkMoneda: number): Promise<void> {
    const respuesta: any = await this.monedas.obtenerDetalleMoneda(pkMoneda).toPromise();
    const moneda = respuesta.monedas;
    this.form.patchValue({
      coin: moneda.coin
    });
  }

  protected registrarMoneda(): void {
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
      '¿Está seguro de continuar con el registro de la moneda?',
      'question',
      'Registrar moneda'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.monedas.registrarMoneda(this.form.value).toPromise().then(
        respuesta => {
          this.pkMoneda = respuesta.pkMoneda;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalleMoneda(respuesta.pkMoneda).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar la moneda', 'error')
      );
    });
  }

  protected actualizarMoneda(): void {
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
      '¿Está seguro de continuar con la actualización de la moneda?',
      'question',
      'Actualizar moneda'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const data = {
        pkMoneda: this.pkMoneda,
        moneda: this.form.value
      };

      this.monedas.actualizarMoneda(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleMoneda(this.pkMoneda).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar la moneda', 'error')
      );
    });
  }
}
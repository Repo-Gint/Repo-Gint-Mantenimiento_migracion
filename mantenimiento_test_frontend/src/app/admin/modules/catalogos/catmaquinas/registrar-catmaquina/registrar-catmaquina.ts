import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { CatmaquinasService } from '../../../../services/api/catmaquinas/catmaquinas';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-catmaquina',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
  standalone: true,
  templateUrl: './registrar-catmaquina.html',
  styleUrl: './registrar-catmaquina.css',
})
export class RegistrarCatmaquina extends BaseFormModal implements OnInit {
  @Input() pkCatalogoMaquina: any = null;

  protected form!: FormGroup;
  protected etiquetasCampos: { [key: string]: string } = {
    cat_machines: 'Catálogo Máquina'
  };

  constructor(
    private ch:          ChangeDetectorRef,
    private fb:          FormBuilder,
    private messages:    MessagesService,
    private catmaquinas: CatmaquinasService
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormCatMaquinas();

    if (this.pkCatalogoMaquina != null) {
      await this.obtenerDetalleCatalogoMaquina(this.pkCatalogoMaquina);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormCatMaquinas(): void {
    this.form = this.fb.group({
      cat_machines: [null, [Validators.required, Validators.maxLength(60), Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s-]+$')]]
    });
  }

  public async obtenerDetalleCatalogoMaquina(pkCatalogoMaquina: number): Promise<void> {
    const respuesta: any = await this.catmaquinas.obtenerDetalleCatalogoMaquina(pkCatalogoMaquina).toPromise();
    const catmaquina = respuesta.catmaquinas;
    this.form.patchValue({
      cat_machines: catmaquina.cat_machines
    });
  }

  protected registrarCatalogoMaquina(): void {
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
      '¿Está seguro de continuar con el registro del catálogo máquina?',
      'question',
      'Registrar Catálogo Máquina'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.catmaquinas.registrarCatalogoMaquina(this.form.value).toPromise().then(
        respuesta => {
          this.pkCatalogoMaquina = respuesta.pkCatalogoMaquina;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalleCatalogoMaquina(respuesta.pkCatalogoMaquina).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar el catálogo máquina', 'error')
      );
    });
  }

  protected actualizarCatalogoMaquina(): void {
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
      '¿Está seguro de continuar con la actualización del catálogo máquina?',
      'question',
      'Actualizar Catálogo Máquina'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      const data = {
        pkCatalogoMaquina: this.pkCatalogoMaquina,
        catmaquina: this.form.value
      };

      this.catmaquinas.actualizarCatalogoMaquina(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleCatalogoMaquina(this.pkCatalogoMaquina).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el catálogo máquina', 'error')
      );
    });
  }
}
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-departamento',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
  standalone: true,
  templateUrl: './registrar-departamento.html',
  styleUrl: './registrar-departamento.css',
})
export class RegistrarDepartamento extends BaseFormModal implements OnInit {
  @Input() pkDepartamento: any = null;

  protected form!: FormGroup;
  protected etiquetasCampos: { [key: string]: string } = {
    Departament_ES: 'Departamento (ES)',
    Departament_EN: 'Departamento (EN)',
    Acronym: 'Acronym (Abreviatura)'
  };

  constructor(
    private ch:            ChangeDetectorRef,
    private fb:            FormBuilder,
    private messages:      MessagesService,
    private departamentos: DepartamentosService
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormDepartamentos();

    if (this.pkDepartamento != null) {
      await this.obtenerDetalleDepartamento(this.pkDepartamento);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormDepartamentos(): void {
    this.form = this.fb.group({
      Departament_ES: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+$')]],
      Departament_EN: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+$')]],
      Acronym:        [null, [Validators.required, Validators.minLength(2), Validators.maxLength(5), Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ]+$')]],
    });
  }

  public async obtenerDetalleDepartamento(pkDepartamento: number): Promise<void> {
    const respuesta: any = await this.departamentos.obtenerDetalleDepartamento(pkDepartamento).toPromise();
    const departamento = respuesta.departamento;

    this.form.patchValue({
      Departament_ES: departamento.Departament_ES,
      Departament_EN: departamento.Departament_EN,
      Acronym:        departamento.Acronym
    });
  }

  protected registrarDepartamento(): void {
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
      '¿Está seguro de continuar con el registro del departamento?',
      'question',
      'Registrar departamento'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.departamentos.registrarDepartamento(this.form.value).toPromise().then(
        respuesta => {
          this.pkDepartamento = respuesta.pkDepartamento;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalleDepartamento(respuesta.pkDepartamento).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar el departamento', 'error')
      );
    });
  }

  protected actualizarDepartamento(): void {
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
      '¿Está seguro de continuar con la actualización del departamento?',
      'question',
      'Actualizar departamento'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const data = {
        pkDepartamento: this.pkDepartamento,
        departamento: this.form.value
      };

      this.departamentos.actualizarDepartamento(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleDepartamento(this.pkDepartamento).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el departamento', 'error')
      );
    });
  }
}
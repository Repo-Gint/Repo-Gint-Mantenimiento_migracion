import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { EmpleadosService } from '../../../../services/api/empleados/empleados';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { SelectorFlipGlobal } from '../../../../components/selector-flip-global/selector-flip-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-empleado',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal, SelectorFlipGlobal],
  standalone: true,
  templateUrl: './registrar-empleado.html',
  styleUrl: './registrar-empleado.css',
})
export class RegistrarEmpleado extends BaseFormModal implements OnInit {
  @Input() pkEmpleado: any = null;

  protected form!: FormGroup;
  protected listadepartamento: any[] = [];
  protected etiquetasCampos: { [key: string]: string } = {
    id_departament: 'Departamento',
    slug: 'Abreviatura',
    name: 'Nombre',
    paternal: 'Apellido Paterno',
    maternal: 'Apellido Materno'
  };

  constructor(
    private messages:      MessagesService,
    private ch:            ChangeDetectorRef,
    private fb:            FormBuilder,
    private empleados:     EmpleadosService,
    private departamentos: DepartamentosService
  ) {
    super();
  }

  get pkValido(): any {
    return (this.pkEmpleado != null && this.pkEmpleado !== 0) ? this.pkEmpleado : null;
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormEmpleados();
    await this.obtenerListaDepartamento();

    if (this.pkValido !== null) {
      await this.obtenerDetalleEmpleado(this.pkValido);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormEmpleados(): void {
    this.form = this.fb.group({
      id_departament: ['',   [Validators.required]],
      slug:           [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-_]+$')]],
      name:           [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
      paternal:       [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
      maternal:       [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
    });
  }

  public async obtenerDetalleEmpleado(pkEmpleado: number): Promise<void> {
    const respuesta: any = await this.empleados.obtenerDetalleEmpleado(pkEmpleado).toPromise();
    const raw = respuesta.empleado ?? respuesta.empleados;
    const empleado = Array.isArray(raw) ? raw[0] : raw;

    if (!empleado) return;

    this.form.patchValue({
      id_departament: empleado.id_departament,
      slug:           empleado.slug,
      name:           empleado.name,
      paternal:       empleado.paternal,
      maternal:       empleado.maternal
    });

    this.ch.detectChanges();
  }

  public async obtenerListaDepartamento(): Promise<void> {
    const respuesta: any = await this.departamentos.obtenerListaDepartamentos().toPromise();
    this.listadepartamento = respuesta.departaments || [];
    this.ch.detectChanges();
  }

  protected registrarEmpleado(): void {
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
      '¿Está seguro de continuar con el registro del empleado?',
      'question',
      'Registrar empleado'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.empleados.registrarEmpleado(this.form.value).toPromise().then(
        respuesta => {
          this.pkEmpleado = respuesta.pkEmpleado;
          this.form.markAsPristine();
          this.ch.detectChanges();

          this.obtenerDetalleEmpleado(respuesta.pkEmpleado).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar el empleado', 'error')
      );
    });
  }

  protected actualizarEmpleado(): void {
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
      '¿Está seguro de continuar con la actualización del empleado?',
      'question',
      'Actualizar empleado'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      const data = {
        pkEmpleado: this.pkValido,
        empleado: this.form.value
      };

      this.empleados.actualizarEmpleado(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleEmpleado(this.pkValido).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el empleado', 'error')
      );
    });
  }
}
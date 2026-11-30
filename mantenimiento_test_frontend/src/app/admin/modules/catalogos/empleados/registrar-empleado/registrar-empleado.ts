import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModalService } from '../../../../services/modal/modal';
import { MessagesService } from '../../../../services/messages/messages';
import { EmpleadosService } from '../../../../services/api/empleados/empleados';
import { DepartamentosService } from '../../../../services/api/departamentos/departamentos';

@Component({
  selector: 'app-registrar-empleado',
  imports: [CommonModule, ReactiveFormsModule],
  standalone: true,
  templateUrl: './registrar-empleado.html',
  styleUrl: './registrar-empleado.css',
})
export class RegistrarEmpleado implements OnInit {
  @Input() pkEmpleado: any = null;

  protected formEmpleado!: FormGroup;
  protected listadepartamento: any[] = [];

  constructor(
    private modal:         ModalService,
    private messages:      MessagesService,
    private ch:            ChangeDetectorRef,
    private fb:            FormBuilder,
    private empleados:     EmpleadosService,
    private departamentos: DepartamentosService     
  ) {}

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormEmpleados();
    await this.obtenerListaDepartamento();

    if (this.pkEmpleado != null && this.pkEmpleado !== 0) {
      await this.obtenerDetalleEmpleado(this.pkEmpleado);
    }

    this.messages.cerrarMensajes();
  }
  
  protected crearFormEmpleados(): void {
    this.formEmpleado = this.fb.group({
      id_departament:  ['',   [Validators.required]],
      slug:            [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-_]+$')]],
      name:            [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
      paternal:        [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
      maternal:        [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s.-]+$')]],
    });
  }

  public async obtenerDetalleEmpleado(pkEmpleado: number): Promise<void> {
    return this.empleados.obtenerDetalleEmpleado(pkEmpleado).toPromise().then(
      respuesta => {
        const raw = respuesta.empleado ?? respuesta.empleados;
        const empleado = Array.isArray(raw) ? raw[0] : raw;

        if (!empleado) return;

        this.formEmpleado.get('id_departament')?.setValue(empleado.id_departament);
        this.formEmpleado.get('slug')?.setValue(empleado.slug);
        this.formEmpleado.get('name')?.setValue(empleado.name);
        this.formEmpleado.get('paternal')?.setValue(empleado.paternal);
        this.formEmpleado.get('maternal')?.setValue(empleado.maternal);

        this.ch.detectChanges();
      }
    );
  }

  public async obtenerListaDepartamento(): Promise<void> {
    return this.departamentos.obtenerListaDepartamentos().toPromise().then(
      respuesta => {
        this.listadepartamento = respuesta.departaments || [];
        this.ch.detectChanges();
      }
    );
  }

  protected registrarEmpleado(): void {
    if (this.formEmpleado.invalid) {
      this.formEmpleado.markAllAsTouched();
      this.messages.mensajeGenerico(
        'Aún hay campos vacíos o que no cumplen con la estructura correcta.',
        'info',
        'Los campos requeridos están marcados con un *'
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

      const empleado: any = this.formEmpleado.value;

      this.empleados.registrarEmpleado(empleado).toPromise().then(
        respuesta => {
          this.pkEmpleado = respuesta.pkEmpleado;
          this.ch.detectChanges();

          this.obtenerDetalleEmpleado(respuesta.pkEmpleado).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        }, error => {
          this.messages.mensajeGenerico('error', 'error');
        }
      );
    });
  }

  protected actualizarEmpleado(): void {
    if (this.formEmpleado.invalid) {
      this.formEmpleado.markAllAsTouched();
      this.messages.mensajeGenerico(
        'Aún hay campos vacíos o que no cumplen con la estructura correcta.',
        'info',
        'Los campos requeridos están marcados con un *'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de continuar con la actualización del empleado?',
      'question',
      'Actualizar empleado'
    ).then(
      res => {
        if (!res.isConfirmed) return;
        this.messages.mensajeEsperar();

        const data: any = {
          pkEmpleado: this.pkEmpleado,
          empleado: this.formEmpleado.value
        };

        this.empleados.actualizarEmpleado(data).toPromise().then(
          respuesta => {
            this.obtenerDetalleEmpleado(this.pkEmpleado).then(() => {
              this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
            });
          }, error => {
            this.messages.mensajeGenerico('error', 'error');
          }
        );
      }
    );
  }

  get cambiosForm(): boolean {
    return this.formEmpleado.dirty;
  }

  public cerrarModal(): void {
    if (!this.cambiosForm) {
      this.modal.cerrarModal();
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de cerrar sin guardar cambios?',
      'question',
      'Cancelar registro'
    ).then(
      res => {
        if (!res.isConfirmed) return;
        this.modal.cerrarModal();
      }
    );
  }
}
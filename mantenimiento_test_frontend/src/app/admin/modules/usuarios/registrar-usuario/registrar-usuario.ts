import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MessagesService } from '../../../services/messages/messages';
import { UsuariosService } from '../../../services/api/usuarios/usuarios';
import { ModalFormularioGlobal } from '../../../components/modal-formulario-global/modal-formulario-global';
import { SelectorFlipGlobal } from '../../../components/selector-flip-global/selector-flip-global';
import { BaseFormModal } from '../../../components/base-form-modal.ts/base-form-modal.ts';
import { ModalService } from '../../../services/modal/modal';


@Component({
  selector: 'app-registrar-usuario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal, SelectorFlipGlobal],
  templateUrl: './registrar-usuario.html',
  styleUrl: './registrar-usuario.css',
})
export class RegistrarUsuario extends BaseFormModal implements OnInit {
  @Input() pkUsuario: any = null;

  protected form!: FormGroup;

  protected listaRol:              any[] = [];
  protected listaempleado:         any[] = [];
  protected listaPermisos:         any[] = [];
  protected listadepartamento:     any[] = [];
  protected permisosSeleccionados: number[] = [];

  protected mostrarPermisos: boolean = false;

  protected passwordStrength: number = 0;
  protected strengthColorClass: string = 'bg-danger';
  protected passwordFeedbackText: string = 'Contraseña vacía';

  protected etiquetasCampos: { [key: string]: string } = {
    id_departament: 'Departamento',
    id_employee: 'Empleado',
    busines_mail: 'Correo Empresarial',
    password: 'Contraseña',
    id_rol_users: 'Rol de Usuario'
  };

  constructor(
    private fb:       FormBuilder,
    private messages: MessagesService,
    private usuarios: UsuariosService,
    private ch:       ChangeDetectorRef,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormUsuario();
    await this.obtenerRecursosRegistroUsuario();

    if (this.pkUsuario != null) {
      await this.obtenerDetalleUsuario(this.pkUsuario);
    }

    this.messages.cerrarMensajes();
  }

  private crearFormUsuario(): void {
    const passwordValidators = this.pkUsuario == null
      ? [Validators.required, Validators.minLength(6)]
      : [Validators.minLength(6)];

    this.form = this.fb.group({
      id_employee:    ['', [Validators.required]],
      id_rol_users:   ['', [Validators.required]],
      id_departament: ['', [Validators.required]],
      busines_mail:   ['', [Validators.required, Validators.email]],
      password:       ['', passwordValidators],
      permisos:       [[]]
    });
  }

  public async onCambioDepartamento(idDepartamento: any): Promise<void> {
    this.form.get('id_employee')?.setValue('');
    this.form.get('id_employee')?.markAsUntouched();
    await this.cargarEmpleadosPorDepartamento(idDepartamento);
  }

  public onCambioRol(idRol: any): void {
    this.verificarVisibilidadPermisos(idRol);
  }

  protected onPasswordInput(event: any): void {
    const val = event.target.value || '';
    const len = val.length;

    if (len === 0) {
      this.passwordStrength = 0;
      this.strengthColorClass = 'bg-danger';
      this.passwordFeedbackText = 'Contraseña vacía';
    } else if (len <= 2) {
      this.passwordStrength = 1;
      this.strengthColorClass = 'bg-danger';
      this.passwordFeedbackText = 'Seguridad Baja (Muy corta)';
    } else if (len <= 5) {
      this.passwordStrength = 2;
      this.strengthColorClass = 'bg-warning';
      this.passwordFeedbackText = 'Seguridad Media';
    } else if (len <= 7) {
      this.passwordStrength = 3;
      this.strengthColorClass = 'bg-warning';
      this.passwordFeedbackText = 'Seguridad Buena';
    } else {
      this.passwordStrength = 4;
      this.strengthColorClass = 'bg-success';
      this.passwordFeedbackText = 'Seguridad Alta (Segura)';
    }
    this.ch.detectChanges();
  }

  protected togglePermisoCard(idPermission: number): void {
    if (this.esPermisoSeleccionado(idPermission)) {
      this.permisosSeleccionados = this.permisosSeleccionados.filter(id => id !== idPermission);
    } else {
      this.permisosSeleccionados.push(idPermission);
    }
    this.form.markAsDirty();
    this.ch.detectChanges();
  }

  private verificarVisibilidadPermisos(idRol: any): void {
    if (!idRol) {
      this.mostrarPermisos = false;
      this.permisosSeleccionados = [];
    } else {
      this.mostrarPermisos = true;
    }
    this.ch.detectChanges();
  }

  protected esPermisoSeleccionado(idPermission: number): boolean {
    return this.permisosSeleccionados.includes(idPermission);
  }

  public async obtenerDetalleUsuario(pkUsuario: number): Promise<void> {
    const respuesta: any = await this.usuarios.obtenerDetalleUsuario(pkUsuario).toPromise();
    const usuario = respuesta.usuario;

    if (usuario.id_departament) {
      await this.cargarEmpleadosPorDepartamento(usuario.id_departament);
    }

    this.form.patchValue({
      id_rol_users:   usuario.id_rol_users,
      id_departament: usuario.id_departament,
      id_employee:    usuario.id_employee,
      busines_mail:   usuario.busines_mail
    });

    this.permisosSeleccionados = usuario.permisos || [];
    this.verificarVisibilidadPermisos(usuario.id_rol_users);

    if (usuario.password) {
      this.onPasswordInput({ target: { value: '123456' } });
    }

    this.ch.detectChanges();
  }

  private async obtenerRecursosRegistroUsuario(): Promise<void> {
    try {
      const respuesta: any = await this.usuarios.obtenerRecursosRegistroUsuario().toPromise();

      this.listaRol          = respuesta.recursos.listaRol || [];
      this.listadepartamento = respuesta.recursos.listadepartamento || [];
      this.listaempleado     = [];
      this.listaPermisos     = respuesta.recursos.listaPermisos || [];

      const rolActual = this.form.get('id_rol_users')?.value;
      if (rolActual) {
        this.verificarVisibilidadPermisos(rolActual);
      }

      this.ch.detectChanges();
    } catch (error) {
      this.messages.mensajeGenerico('Error al cargar los recursos de usuario', 'error');
    }
  }

  protected async cargarEmpleadosPorDepartamento(idDepartamento: any): Promise<void> {
    if (!idDepartamento) {
      this.listaempleado = [];
      this.ch.detectChanges();
      return;
    }

    try {
      const respuesta: any = await this.usuarios.obtenerEmpleadosPorDepartamento(Number(idDepartamento)).toPromise();
      this.listaempleado = respuesta.empleados || [];
      this.ch.detectChanges();
    } catch (error) {
      this.listaempleado = [];
      this.messages.mensajeGenerico('Error al cargar los empleados del departamento', 'error');
    }
  }

  protected registrarUsuario(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.messages.mensajeGenerico(
        `Por favor verifica los siguientes campos: ${this.obtenerCamposInvalidosTexto()}.`,
        'info',
        'Campos Obligatorios'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de registrar el usuario con sus permisos?',
      'question',
      'Registrar usuario'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const payload = {
        ...this.form.value,
        permisos: this.mostrarPermisos ? this.permisosSeleccionados : []
      };

      this.usuarios.registrarUsuario(payload).subscribe({
        next: (res: any) => {
          this.pkUsuario = res.pkUsuario ?? this.pkUsuario;
          this.form.markAsPristine();
          this.messages.cerrarMensajes();
          this.messages.mensajeGenerico(res.mensaje, 'success', res.title);
          this.modal.cerrarModal();
        },
        error: (err) => {
          this.messages.cerrarMensajes();
          if (err.status === 409) {
            this.messages.mensajeGenerico(err.error.message, 'info', err.error.title);
            return;
          }
          this.messages.mensajeGenerico('Error al registrar usuario', 'error', 'Error');
        }
      });
    });
  }

  protected actualizarUsuario(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.messages.mensajeGenerico(
        `Por favor verifica los siguientes campos: ${this.obtenerCamposInvalidosTexto()}.`,
        'info',
        'Campos Obligatorios'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de continuar con la actualización del usuario?',
      'question',
      'Actualizar usuario'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const data: any = {
        pkUsuario: this.pkUsuario,
        usuario: {
          ...this.form.value,
          permisos: this.mostrarPermisos ? this.permisosSeleccionados : []
        }
      };

      this.usuarios.actualizarUsuario(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleUsuario(this.pkUsuario).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
            this.modal.cerrarModal();
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar el usuario', 'error')
      );
    });
  }
}
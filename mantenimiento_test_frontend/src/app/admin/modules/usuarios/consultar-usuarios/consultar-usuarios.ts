import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MessagesService } from '../../../services/messages/messages';
import { ModalService } from '../../../services/modal/modal';
import { UsuariosService } from '../../../services/api/usuarios/usuarios';
import { RegistrarUsuario } from '../registrar-usuario/registrar-usuario';
import { Paginacion, TablaCatalogoGlobal } from '../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
  selector: 'app-consultar-usuarios',
  imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
  standalone: true,
  templateUrl: './consultar-usuarios.html',
  styleUrl: './consultar-usuarios.css',
})
export class ConsultarUsuarios {
  @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

  protected datosTabla: any[] = [];
  protected datosPaginados: any[] = [];
  protected paginadorUsuarios: any = null;

  protected filtroEstado: string = 'todos';
  private ultimaPaginacion: Paginacion = { page: 1, perPage: 10, search: '' };
  private cargaInicialCompleta: boolean = false;

  constructor(
    private modal: ModalService,
    private usuarios: UsuariosService,
    private messages: MessagesService,
    private ch: ChangeDetectorRef,
  ) {}

  public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
    this.ultimaPaginacion = evento.paginacion;

    if (evento.mostrarLoader && !this.cargaInicialCompleta) {
      this.messages.mensajeEsperar();
    }

    try {
      const respuesta: any = await firstValueFrom(this.usuarios.obtenerListaGeneralUsuarios());
      this.datosTabla = (respuesta.usuarios || []).map((u: any) => ({
        ...u,
        activo: Number(u.active) === 1 || u.active === true
      }));

      this.procesarYEmpaquetarDatos();
    } catch (error: any) {
      this.datosTabla = [];
      if (evento.mostrarLoader) {
        const respuesta = error.error || { message: 'Error inesperado al cargar usuarios', title: 'Error' };
        this.messages.mensajeGenerico(respuesta.message, 'error', respuesta.title);
      }
    } finally {
      if (evento.mostrarLoader && !this.cargaInicialCompleta) {
        this.cargaInicialCompleta = true;
        this.messages.cerrarMensajes();
      }
      this.ch.markForCheck();
    }
  }

  public setFiltroEstado(nuevoEstado: string): void {
    this.filtroEstado = nuevoEstado;
    this.ultimaPaginacion.page = 1;
    this.procesarYEmpaquetarDatos();
  }

  private procesarYEmpaquetarDatos(): void {
    const query = (this.ultimaPaginacion.search || '').toLowerCase().trim();

    const resultado = this.datosTabla.filter((usuario: any) => {
      const cumpleBusqueda = !query ||
        (usuario.empleado && usuario.empleado.toLowerCase().includes(query)) ||
        (usuario.rol && usuario.rol.toLowerCase().includes(query)) ||
        (usuario.busines_mail && usuario.busines_mail.toLowerCase().includes(query)) ||
        (usuario.Departament_ES && usuario.Departament_ES.toLowerCase().includes(query));

      const cumpleEstatus =
        this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos' && usuario.activo) ||
        (this.filtroEstado === 'inactivos' && !usuario.activo);

      return cumpleBusqueda && cumpleEstatus;
    });

    const total = resultado.length;
    const perPage = this.ultimaPaginacion.perPage || 10;
    const lastPage = Math.ceil(total / perPage) || 1;
    const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

    const inicio = (currentPage - 1) * perPage;
    const fin = inicio + perPage;

    this.paginadorUsuarios = {
      data: resultado.slice(inicio, fin),
      current_page: currentPage,
      last_page: lastPage,
      total: total
    };
  }

  get totalAdministradores(): number {
    return this.datosTabla.filter(u => String(u.rol || '').toLowerCase().includes('admin')).length;
  }

  get totalTecnicos(): number {
    return this.datosTabla.filter(u => String(u.rol || '').toLowerCase().includes('tecnico') || String(u.rol || '').toLowerCase().includes('técnico')).length;
  }

  protected cambiarStatus(usuario: any): void {
    this.messages.mensajeConfirmacionCustom(
      `¿Está seguro de ${usuario.activo ? 'inactivar' : 'activar'} el usuario?`,
      'question',
      `${usuario.activo ? 'Inactivar' : 'Activar'} usuario`
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      this.usuarios.cambiarStatusUsuario(usuario.id_users).subscribe({
        next: (respuesta) => {
          this.tablaGlobal?.refrescar();
          this.messages.mensajeGenerico(respuesta.message, 'success', respuesta.title);
        },
        error: (error) => {
          const respuesta = error.error || { message: 'Error inesperado', title: 'Error' };
          this.messages.mensajeGenerico(respuesta.message, 'error', respuesta.title);
        }
      });
    });
  }

  public abrirModalRegistrarUsuario(pkUsuario: number | null): void {
    const data: any = { pkUsuario };
    this.modal.abrirModalConComponente(RegistrarUsuario, data, 'lg-modal');
  }
}
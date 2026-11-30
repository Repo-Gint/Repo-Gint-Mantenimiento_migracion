import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessagesService } from '../../../services/messages/messages';
import { OrdenesService } from '../../../services/api/ordenes/ordenes';
import { UsuariosService } from '../../../services/api/usuarios/usuarios';
import { ModalService } from '../../../services/modal/modal';

declare var bootstrap: any;

@Component({
  selector: 'app-chat-ordenes',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  standalone: true,
  templateUrl: './chat-orders.html',
  styleUrl: './chat-orders.css',
})
export class ChatOrdenesComponent implements OnInit {
  @Input() pkOrden: any = null;

  protected datosTabla:        any[] = [];
  protected formChat!:         FormGroup;
  protected formOrden!:        FormGroup;
  protected formSolucion!:     FormGroup;
  protected formComentario!:   FormGroup;
  protected formReasignacion!: FormGroup;

  protected mensajesOrden:     any[] = [];
  protected images:            any[] = [];
  protected resolutionImages:  File[] = [];
  protected listaMonedas:      any[] = [];
  protected listaStatusOrden:  any[] = [];
  protected listaTecnicos:     any[] = [];

  protected listaAreas:             any[] = [];
  protected listaMaquinas:          any[] = [];
  protected listaDepartamentos:     any[] = [];
  protected listaEmpleados:         any[] = [];
  protected listatipoMantenimiento: any[] = [];
  protected listatipoOrden:         any[] = [];
  protected listaprioridadOrden:    any[] = [];
  protected listacatalogogoMaquina: any[] = [];

  protected rolUsuario:           number = 1;
  protected idUsuarioSesion:      number = 1;
  protected nombreUsuarioSesion:  string = 'Usuario';
  protected estatusPendienteModal: number = 3;
  protected tituloModalComentario: string = '';
  protected labelModalComentario:  string = '';

  protected cargandoMensajes:     boolean = false;
  protected enviandoMensajeState: boolean = false;

  constructor(
    private messages: MessagesService,
    private ordenes: OrdenesService,
    private usuarios: UsuariosService,
    private ch: ChangeDetectorRef,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private modal: ModalService
  ) {}

  get esAdminOTecnico(): boolean {
    return this.rolUsuario === 2 || this.rolUsuario === 3;
  }

  get esOrdenCerrada(): boolean {
    const status = Number(this.datosTabla[0]?.id_status_order || 0);
    return status === 4 || status === 5;
  }

  get statusDisponiblesSelect(): any[] {
    const estatusActual = Number(this.datosTabla[0]?.id_status_order || 0);
    return this.listaStatusOrden.filter((st: any) => {
      const id = Number(st.id_status_order);
      if (id === estatusActual) return true;
      return [3, 4, 5, 6].includes(id);
    });
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();
    try {
      this.crearFormChat();
      this.crearFormOrdenBase();
      this.crearFormSolucionBase();
      this.crearFormComentario();
      this.crearFormReasignacion();

      await this.verificarUsuarioSesion();

      await Promise.all([
        this.obtenerRecursosRegistroOrden(),
        this.obtenerStatusOrdenes()
      ]);

      if (this.pkOrden == null) {
        const paramKeys = this.route.snapshot.paramMap.keys;
        for (const key of paramKeys) {
          const val = this.route.snapshot.paramMap.get(key);
          if (val && !isNaN(Number(val))) {
            this.pkOrden = Number(val);
            break;
          }
        }
      }

      if (this.pkOrden != null) {
        await Promise.all([
          this.obtenerDetalleOrden(this.pkOrden),
          this.obtenerMensajesOrden(this.pkOrden)
        ]);
      } else {
        console.warn('Advertencia: pkOrden es nulo, no se puede consultar la orden.');
      }
    } catch (error) {
      console.error('Error en ngOnInit:', error);
      this.messages.mensajeGenerico('Ocurrió un error al cargar el chat de la orden', 'error');
    } finally {
      this.messages.cerrarMensajes();
    }
  }

  private async verificarUsuarioSesion(): Promise<void> {
    try {
      const respuesta: any = await this.usuarios.obtenerPermisosUsuarioActual().toPromise();
      this.rolUsuario          = Number(respuesta?.id_rol_users || 1);
      this.idUsuarioSesion     = Number(respuesta?.id_users || 1);
      this.nombreUsuarioSesion = respuesta?.nombre_empleado || (this.esAdminOTecnico ? 'Soporte Técnico' : 'Solicitante');
    } catch (error) {
      this.rolUsuario = 1;
    }
  }

  protected mostrarSeparadorFecha(index: number): boolean {
    if (index === 0) return true;
    const fechaActual = this.obtenerFechaSolo(this.mensajesOrden[index]?.created_at || this.mensajesOrden[index]?.send_date);
    const fechaAnterior = this.obtenerFechaSolo(this.mensajesOrden[index - 1]?.created_at || this.mensajesOrden[index - 1]?.send_date);
    return fechaActual !== fechaAnterior;
  }

  protected mostrarRemitente(index: number): boolean {
    if (index === 0) return true;
    if (this.mostrarSeparadorFecha(index)) return true;

    const actual = this.mensajesOrden[index];
    const anterior = this.mensajesOrden[index - 1];

    const remitenteActual = actual.remitente_nombre || actual.remitente || actual.es_admin;
    const remitenteAnterior = anterior.remitente_nombre || anterior.remitente || anterior.es_admin;

    return remitenteActual !== remitenteAnterior;
  }

  private obtenerFechaSolo(fechaStr: string): string {
    if (!fechaStr) return '';
    return fechaStr.split(' ')[0] || fechaStr.split('T')[0] || '';
  }

  protected obtenerHora(fechaStr: string): string {
    if (!fechaStr) return '';
    const partes = fechaStr.split(' ');
    if (partes.length > 1) {
      const horaMin = partes[1].split(':');
      return `${horaMin[0]}:${horaMin[1]}`;
    }
    return fechaStr;
  }

  private crearFormChat(): void {
    this.formChat = this.fb.group({
      subject: ['', Validators.required],
      content: ['', Validators.required]
    });
  }

  private crearFormOrdenBase(): void {
    this.formOrden = this.fb.group({
      id_area: [null],
      id_type_orders: [null],
      id_cat_machines: [null],
      id_machines: [null],
      id_priority: [null],
      id_employee: [null],
      id_departaments: [null],
      id_type_maintenances: [null],
      problem_description: ['']
    });
  }

  private crearFormSolucionBase(): void {
    this.formSolucion = this.fb.group({
      id_order: [null, Validators.required],
      id_status_order: [5, Validators.required],
      business_mail: [''],
      id_users: [1],
      id_coin: [null, Validators.required],
      order_cost: [null, [Validators.required, Validators.min(0)]],
      resolution: ['', Validators.required],
      spare_parts: [''],
      materials: ['']
    });
  }

  private crearFormComentario(): void {
    this.formComentario = this.fb.group({
      comentario: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  private crearFormReasignacion(): void {
    this.formReasignacion = this.fb.group({
      motivo: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  public async obtenerRecursosRegistroOrden(): Promise<void> {
    const respuesta: any = await this.ordenes.obtenerRecursosRegistroOrden().toPromise();
    const recursos = respuesta?.recursos || respuesta;

    this.listaAreas             = Array.isArray(recursos?.listaareas) ? recursos.listaareas : [];
    this.listaMaquinas          = Array.isArray(recursos?.listamaquinas) ? recursos.listamaquinas : [];
    this.listaDepartamentos     = Array.isArray(recursos?.listadepartamentos) ? recursos.listadepartamentos : [];
    this.listaEmpleados         = Array.isArray(recursos?.listaempleados) ? recursos.listaempleados : [];
    this.listatipoMantenimiento = Array.isArray(recursos?.listatipomantenimiento) ? recursos.listatipomantenimiento : [];
    this.listatipoOrden         = Array.isArray(recursos?.listatipoorden) ? recursos.listatipoorden : [];
    this.listaprioridadOrden    = Array.isArray(recursos?.listaprioridadorden) ? recursos.listaprioridadorden : [];
    this.listacatalogogoMaquina = Array.isArray(recursos?.listacatalogomaquina) ? recursos.listacatalogomaquina : [];

    this.ch.detectChanges();
  }

  public async obtenerStatusOrdenes(): Promise<void> {
    try {
      const respuesta: any = await this.ordenes.obtenerStatusOrdenes().toPromise();
      const datos = respuesta?.ordenes || respuesta?.data || respuesta || [];
      this.listaStatusOrden = Array.isArray(datos)
        ? datos.filter((item: any) => Number(item.active) === 1 || item.active === undefined)
        : [];
      this.ch.detectChanges();
    } catch (error) {
      console.error('Error al obtener cat_status_order:', error);
    }
  }

  public async obtenerMensajesOrden(idOrder: number): Promise<void> {
    this.cargandoMensajes = true;
    this.ch.detectChanges();

    try {
      const respuesta: any = await this.ordenes.obtenerMensajesOrden(idOrder).toPromise();
      this.mensajesOrden = respuesta?.mensajes || respuesta?.data || [];
    } catch (error) {
      console.error('Error al cargar mensajes:', error);
      this.messages.mensajeGenerico('Error al cargar el historial de mensajes', 'error');
    } finally {
      this.cargandoMensajes = false;
      this.ch.detectChanges();
    }
  }

  public async obtenerDetalleOrden(pkOrden: number): Promise<void> {
    try {
      const respuesta: any = await this.ordenes.obtenerDetalleOrden(pkOrden).toPromise();
      const orden = respuesta?.orden || respuesta;
      const evidencias = respuesta?.evidencias || [];

      if (orden) {
        orden.id_status_order = Number(orden.id_status_order);
        orden.usuariosAsignados = respuesta?.usuariosAsignados || [];
      }

      setTimeout(() => {
        this.datosTabla = orden ? [orden] : [];
        this.images = evidencias;

        if (this.esOrdenCerrada) {
          this.formChat.disable({ emitEvent: false });
        } else {
          this.formChat.enable({ emitEvent: false });
        }

        this.formOrden.patchValue({
          id_area: orden?.id_area || orden?.id_areas,
          id_type_orders: orden?.id_type_orders,
          id_cat_machines: orden?.id_cat_machines || orden?.id_cat_machine || orden?.id_catalogo_maquina,
          id_machines: orden?.id_machines,
          id_priority: orden?.id_priority,
          id_employee: orden?.id_employee,
          id_departaments: orden?.id_departaments,
          id_type_maintenances: orden?.id_type_maintenances,
          problem_description: orden?.problem_description
        }, { emitEvent: false });

        this.ch.detectChanges();
      }, 0);

      const idArea = orden?.id_area || orden?.id_areas;
      const idCatMaquina = orden?.id_cat_machines || orden?.id_cat_machine || orden?.id_catalogo_maquina;

      if (idArea && idCatMaquina) {
        try {
          const res: any = await this.ordenes.obtenerMaquinasPorAreaYCategoria(idArea, idCatMaquina).toPromise();
          const datos = res?.listamaquinas || res?.maquinas || res?.data || res;
          this.listaMaquinas = Array.isArray(datos) ? datos : [];
        } catch (error) {
          this.listaMaquinas = [];
        }
      }
    } catch (error) {
      console.error('Error al obtener detalle:', error);
      this.messages.mensajeGenerico('Ocurrió un error al consultar el detalle de la orden', 'error');
    }
  }

  protected async enviarMensaje(): Promise<void> {
    if (this.esOrdenCerrada) {
      this.messages.mensajeGenerico('La orden está cerrada y no se pueden agregar más mensajes', 'info');
      return;
    }

    if (this.formChat.invalid) {
      this.messages.mensajeGenerico('El asunto y el contenido del mensaje son obligatorios', 'info', 'Campos requeridos');
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de enviar este mensaje?', 'question', 'Enviar mensaje'
    ).then(async res => {
      if (!res.isConfirmed) return;

      this.enviandoMensajeState = true;
      this.ch.detectChanges();

      try {
        const ordenActual = this.datosTabla[0] || {};
        const correoNegocio = ordenActual.busines_mail || ordenActual.correo_electronico || '';

        const payload = {
          id_order: this.pkOrden,
          id_users: this.idUsuarioSesion,
          busines_mail: correoNegocio,
          remitente_nombre: this.nombreUsuarioSesion,
          subject: this.formChat.get('subject')?.value,
          content: this.formChat.get('content')?.value,
          id_status_order: Number(ordenActual.id_status_order) || 1,
          es_admin: this.esAdminOTecnico
        };

        const respuesta: any = await this.ordenes.enviarMensajeOrden(payload).toPromise();

        this.formChat.reset();
        await this.obtenerMensajesOrden(this.pkOrden);

        this.messages.mensajeGenerico(respuesta?.mensaje || 'Mensaje enviado con éxito', 'success', respuesta?.title || 'Éxito');
      } catch (error) {
        console.error('Error al enviar el mensaje:', error);
        this.messages.mensajeGenerico('Ocurrió un error al enviar el mensaje', 'error');
      } finally {
        this.enviandoMensajeState = false;
        this.ch.detectChanges();
      }
    });
  }

  protected cambiarEstatusOrden(orden: any, event: Event): void {
    const selectElement = event.target as HTMLSelectElement;
    const estatusOriginal = Number(orden.id_status_order);
    let nuevoEstatus = Number(selectElement.value);

    if (isNaN(nuevoEstatus) || !nuevoEstatus) {
      const selectedOption = this.statusDisponiblesSelect[selectElement.selectedIndex];
      if (selectedOption) {
        nuevoEstatus = Number(selectedOption.id_status_order);
      }
    }

    // Revertimos visualmente el select hasta que se confirme en el modal correspondiente
    selectElement.value = String(estatusOriginal);

    if (!this.esAdminOTecnico) {
      this.messages.mensajeGenerico('No tienes permisos para cambiar el estatus de la orden.', 'error', 'Acceso denegado');
      return;
    }

    if (this.esOrdenCerrada) {
      this.messages.mensajeGenerico('La orden ya está cerrada y no se puede modificar el estatus.', 'info');
      return;
    }

    if (isNaN(nuevoEstatus) || nuevoEstatus === estatusOriginal) return;

    if (nuevoEstatus === 3) {
      this.abrirModalComentarioEstatus(
        3,
        'Pasar Orden a En Proceso',
        'Escribe el comentario técnico de seguimiento *'
      );
    } else if (nuevoEstatus === 4) {
      this.abrirModalComentarioEstatus(
        4,
        'Cancelar Orden de Mantenimiento',
        'Escribe el motivo por el cual se cancela la orden *'
      );
    } else if (nuevoEstatus === 5) {
      this.abrirModalSolucion(orden);
    } else if (nuevoEstatus === 6) {
      this.abrirModalReasignacion();
    }
  }

  protected abrirModalComentarioEstatus(idStatus: number, titulo: string, label: string): void {
    this.estatusPendienteModal = idStatus;
    this.tituloModalComentario = titulo;
    this.labelModalComentario  = label;
    this.formComentario.reset({ comentario: '' });
    this.ch.detectChanges();

    this.mostrarBootstrapModal('modalComentarioEstatus');
  }

  protected confirmarCambioEstatusConComentario(): void {
    if (this.formComentario.invalid) {
      this.messages.mensajeGenerico('Debes escribir un comentario o motivo válido.', 'info', 'Campo requerido');
      return;
    }

    const ordenActual = this.datosTabla[0] || {};
    const idOrdenBD   = Number(ordenActual.id_order || this.pkOrden);

    const payload = {
      id_order: idOrdenBD,
      id_status_order: this.estatusPendienteModal,
      id_users: this.idUsuarioSesion,
      comentario: this.formComentario.value.comentario.trim()
    };

    this.messages.mensajeEsperar();

    this.ordenes.cambiarStatusYSolucionarOrden(payload).subscribe({
      next: () => {
        this.cerrarBootstrapModal('modalComentarioEstatus');
        this.messages.mensajeGenerico(
          this.estatusPendienteModal === 4
            ? 'La orden fue cancelada, registrada en el chat y notificada al solicitante.'
            : 'Estatus actualizado a En proceso, registrado en el chat y notificado por correo.',
          'success'
        );
        this.obtenerDetalleOrden(this.pkOrden);
        this.obtenerMensajesOrden(this.pkOrden);
      },
      error: (err) => {
        console.error(err);
        this.messages.mensajeGenerico('Ocurrió un error al actualizar el estatus.', 'error');
      }
    });
  }

  protected abrirModalReasignacion(): void {
    this.formReasignacion.reset({ motivo: '' });
    this.listaTecnicos = [];

    this.ordenes.obtenerUsuariosAsignacion(Number(this.pkOrden)).subscribe({
      next: (res: any) => {
        this.listaTecnicos = res?.usuarios || [];
        this.ch.detectChanges();
        this.mostrarBootstrapModal('modalReasignarOrden');
      },
      error: () => {
        this.messages.mensajeGenerico('No se pudieron cargar los técnicos disponibles.', 'error');
      }
    });
  }

  protected toggleTecnicoReasignacion(tecnico: any): void {
    tecnico.checked = !tecnico.checked;
  }

  protected confirmarReasignacionOrden(): void {
    const seleccionados = this.listaTecnicos
      .filter((t: any) => t.checked)
      .map((t: any) => Number(t.value));

    if (seleccionados.length === 0) {
      this.messages.mensajeGenerico('Selecciona al menos un técnico asignado.', 'info', 'Técnicos requeridos');
      return;
    }

    if (this.formReasignacion.invalid) {
      this.messages.mensajeGenerico('Escribe el motivo de la reasignación.', 'info', 'Motivo requerido');
      return;
    }

    const ordenActual = this.datosTabla[0] || {};
    const idOrdenBD   = Number(ordenActual.id_order || this.pkOrden);

    const payload = {
      id_order: idOrdenBD,
      id_status_order: 6,
      id_users: this.idUsuarioSesion,
      idUsuario: seleccionados,
      motivo: this.formReasignacion.value.motivo.trim()
    };

    this.messages.mensajeEsperar();

    this.ordenes.cambiarStatusYSolucionarOrden(payload).subscribe({
      next: () => {
        this.cerrarBootstrapModal('modalReasignarOrden');
        this.messages.mensajeGenerico(
          'Orden reasignada correctamente, registrada en el chat y notificada al solicitante.',
          'success'
        );
        this.obtenerDetalleOrden(this.pkOrden);
        this.obtenerMensajesOrden(this.pkOrden);
      },
      error: (err) => {
        console.error(err);
        this.messages.mensajeGenerico('Ocurrió un error al reasignar la orden.', 'error');
      }
    });
  }

  protected abrirModalSolucion(orden: any): void {
    const idOrdenBD = Number(orden.id_order || orden.pk_orden || this.pkOrden);
    const correoNegocio = orden.busines_mail || orden.correo_electronico || '';

    this.resolutionImages = [];

    this.formSolucion.reset({
      id_order: idOrdenBD,
      id_status_order: 5,
      business_mail: correoNegocio,
      id_users: this.idUsuarioSesion,
      id_coin: null,
      order_cost: null,
      resolution: '',
      spare_parts: '',
      materials: ''
    });

    this.ordenes.obtenerListaMonedas().subscribe({
      next: (res: any) => {
        this.listaMonedas = res?.monedas || res?.data || res || [];
        this.ch.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar monedas:', err);
      }
    });

    setTimeout(() => {
      this.mostrarBootstrapModal('modalSolucionOrden');
    }, 50);
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.resolutionImages = Array.from(input.files);
    }
  }

  protected guardarSolucion(): void {
    if (this.formSolucion.invalid) {
      this.messages.mensajeGenerico('Complete los campos requeridos para la solución', 'info');
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Deseas que el PDF de la orden se envíe adjunto a la notificación de estatus finalizado?',
      'question',
      'Sí, enviar con PDF'
    ).then((confirm: any) => {
      const enviarPdf = confirm.isConfirmed ? 'true' : 'false';

      this.messages.mensajeEsperar();

      const formData = new FormData();
      formData.append('id_order', String(this.formSolucion.value.id_order));
      formData.append('id_status_order', '5');
      formData.append('id_coin', String(this.formSolucion.value.id_coin));
      formData.append('order_cost', String(this.formSolucion.value.order_cost));
      formData.append('resolution', this.formSolucion.value.resolution || '');
      formData.append('spare_parts', this.formSolucion.value.spare_parts || '');
      formData.append('materials', this.formSolucion.value.materials || '');
      formData.append('business_mail', this.formSolucion.value.business_mail || '');
      formData.append('id_users', String(this.formSolucion.value.id_users || this.idUsuarioSesion));
      formData.append('enviar_pdf', enviarPdf);

      if (this.resolutionImages && this.resolutionImages.length > 0) {
        for (let i = 0; i < this.resolutionImages.length; i++) {
          formData.append('files[]', this.resolutionImages[i]);
        }
      }

      this.ordenes.cambiarStatusYSolucionarOrden(formData).subscribe({
        next: () => {
          this.cerrarBootstrapModal('modalSolucionOrden');
          this.messages.mensajeGenerico('Orden finalizada con éxito', 'success');
          this.obtenerDetalleOrden(this.pkOrden);
          this.obtenerMensajesOrden(this.pkOrden);
        },
        error: (err) => {
          console.error(err);
          this.messages.mensajeGenerico('Error al registrar la solución', 'error');
        }
      });
    });
  }

  private mostrarBootstrapModal(idModal: string): void {
    const modalElement = document.getElementById(idModal);
    if (!modalElement) return;
    const bootstrapObj = (window as any).bootstrap || bootstrap;
    if (bootstrapObj && bootstrapObj.Modal) {
      let modalInstance = bootstrapObj.Modal.getInstance(modalElement);
      if (!modalInstance) {
        modalInstance = new bootstrapObj.Modal(modalElement, { backdrop: 'static' });
      }
      modalInstance.show();
    }
  }

  private cerrarBootstrapModal(idModal: string): void {
    const modalElement = document.getElementById(idModal);
    if (!modalElement) return;
    const bootstrapObj = (window as any).bootstrap || bootstrap;
    if (bootstrapObj && bootstrapObj.Modal) {
      const modalInstance = bootstrapObj.Modal.getInstance(modalElement);
      if (modalInstance) {
        modalInstance.hide();
      }
    }
  }
}
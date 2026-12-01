import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModalService } from '../../../services/modal/modal';
import { MessagesService } from '../../../services/messages/messages';
import { OrdenesService } from '../../../services/api/ordenes/ordenes';
import { UsuariosService } from '../../../services/api/usuarios/usuarios';
import { AsignarOrden } from '../asignar-orden/asignar-orden';
import { api } from '../../../../../environments/environments';

@Component({
  selector: 'app-registrar-orden',
  imports: [CommonModule, ReactiveFormsModule],
  standalone: true,
  templateUrl: './registrar-orden.html',
  styleUrl: './registrar-orden.css',
})
export class RegistrarOrden implements OnInit {
  @Input() pkOrden: any = null;
  @ViewChild('problemTextarea') problemTextarea!: ElementRef<HTMLTextAreaElement>;

  protected formOrden!:           FormGroup;
  protected esAdminOTecnico:      boolean = false;
  protected puedeEditar:          boolean = false;
  protected tipoOrdenBloqueado:   boolean = false;
  protected areaBloqueada:        boolean = false;
  protected idStatusOrder:        number | null = null;
  protected usuarioSesion:        any = null;

  protected listaAreas:                 any[] = [];
  protected listaMaquinas:              any[] = [];
  protected listaDepartamentos:         any[] = [];
  protected listaEmpleados:             any[] = [];
  protected listaUsuarios:              any[] = [];
  protected listatipoMantenimiento:     any[] = [];
  protected listatipoOrden:             any[] = [];
  protected listaprioridadOrden:        any[] = [];
  protected listacatalogoMaquina:       any[] = [];
  protected listacatalogoMaquinaBase:   any[] = [];

  protected usuariosAsignados: string[] = [];

  images: any[] = [];
  files: File[] = [];

  protected imagenSeleccionadaZoom: string | null = null;
  protected isDragging: boolean = false;

  protected dropdownAbierto: string | null = null;

  constructor(
    private modal:    ModalService,
    private messages: MessagesService,
    private ordenes:  OrdenesService,
    private usuarios: UsuariosService,
    private ch:       ChangeDetectorRef,
    private fb:       FormBuilder
  ) {}

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();
    try {
      this.crearFormOrden();

      await this.verificarPermisosDesdeApi();
      await this.obtenerRecursosRegistroOrden();
      this.aplicarDatosUsuarioSesion();

      this.formOrden.get('id_type_orders')?.valueChanges.subscribe(() => {
        this.aplicarAreaSegunTipoOrden(true);
        this.actualizarValidadoresPorTipoOrden();
        this.ch.detectChanges();
      });

      this.formOrden.get('id_type_maintenances')?.valueChanges.subscribe(() => {
        if (!this.esMantenimientoPreventivo) {
          this.formOrden.get('delivery_date')?.setValue('', { emitEvent: false });
        }
        this.ch.detectChanges();
      });

      this.formOrden.get('id_area')?.valueChanges.subscribe(() => {
        this.cargarCategoriasPorArea(true);
      });

      this.formOrden.get('id_cat_machines')?.valueChanges.subscribe(() => {
        this.cargarMaquinasFiltradas();
      });

      this.formOrden.get('id_departaments')?.valueChanges.subscribe((idDepto) => {
        if (this.esAdminOTecnico) {
          this.cargarEmpleadosFiltrados();
          this.cargarUsuariosFiltrados();
          this.cargarTiposOrdenPorDepartamento(Number(idDepto));
        }
      });

      if (this.pkOrden != null) {
        await this.obtenerDetalleOrden(this.pkOrden);
      }
    } catch (error) {
      console.error('Error en ngOnInit:', error);
      this.messages.mensajeGenerico('Ocurrió un error al cargar la orden', 'error');
    } finally {
      this.messages.cerrarMensajes();
      this.ch.detectChanges();
    }
  }

  get esOrdenFinalizadaOCancelada(): boolean {
    return this.idStatusOrder === 4 || this.idStatusOrder === 5;
  }

  get esMantenimientoGeneral(): boolean {
    return Number(this.formOrden?.get('id_type_orders')?.value || 0) === 3;
  }

  get esMantenimientoPreventivo(): boolean {
    const idTipoMantenimiento = Number(this.formOrden?.get('id_type_maintenances')?.value || 0);
    const idTipoOrden         = Number(this.formOrden?.get('id_type_orders')?.value || 0);

    const mantenimientoObj = this.listatipoMantenimiento.find(
      m => Number(m.id_type_maintenances) === idTipoMantenimiento
    );
    const esPorTipoMantenimiento = Boolean(
      mantenimientoObj?.type_maintenances?.toLowerCase().includes('preventivo')
    );

    const tipoOrdenObj = this.listatipoOrden.find(
      t => Number(t.id_type_orders) === idTipoOrden
    );
    const esPorTipoOrden = idTipoOrden === 7 || Boolean(
      tipoOrdenObj?.type_orders?.toLowerCase().includes('preventivo')
    );

    return esPorTipoMantenimiento || esPorTipoOrden;
  }

  get mostrarCampoFechaEntrega(): boolean {
    return this.esAdminOTecnico && this.esMantenimientoPreventivo;
  }

  private aplicarAreaSegunTipoOrden(limpiarDependientes: boolean = true): void {
    const idTipoOrden = Number(this.formOrden.get('id_type_orders')?.value || 0);
    const tipoObj = this.listatipoOrden.find(t => Number(t.id_type_orders) === idTipoOrden);
    const idAreaDefault = tipoObj?.id_area_default ? Number(tipoObj.id_area_default) : null;

    if (idAreaDefault) {
      const areaActual = Number(this.formOrden.get('id_area')?.value || 0);
      this.areaBloqueada = true;

      if (areaActual !== idAreaDefault) {
        this.formOrden.get('id_area')?.setValue(idAreaDefault, { emitEvent: false });
        this.cargarCategoriasPorArea(limpiarDependientes, idAreaDefault);
      }
    } else {
      this.areaBloqueada = false;
    }
  }

  private actualizarValidadoresPorTipoOrden(): void {
    const camposMaquinaria = ['id_area', 'id_cat_machines', 'id_machines'];

    if (this.esMantenimientoGeneral) {
      this.areaBloqueada = false;
      camposMaquinaria.forEach(campo => {
        const control = this.formOrden.get(campo);
        control?.clearValidators();
        control?.setValue('', { emitEvent: false });
        control?.updateValueAndValidity({ emitEvent: false });
      });
    } else {
      camposMaquinaria.forEach(campo => {
        const control = this.formOrden.get(campo);
        control?.setValidators([Validators.required]);
        control?.updateValueAndValidity({ emitEvent: false });
      });
    }

    if (!this.esMantenimientoPreventivo) {
      this.formOrden.get('delivery_date')?.setValue('', { emitEvent: false });
    }
  }

  public toggleDropdown(nombreMenu: string): void {
    if ((this.pkOrden !== null && !this.puedeEditar) || this.esOrdenFinalizadaOCancelada) return;

    if (!this.esAdminOTecnico && (nombreMenu === 'departamento' || nombreMenu === 'empleado')) {
      return;
    }

    if (nombreMenu === 'tipoOrden' && this.tipoOrdenBloqueado) {
      return;
    }

    if (nombreMenu === 'area' && this.areaBloqueada) {
      return;
    }

    this.dropdownAbierto = this.dropdownAbierto === nombreMenu ? null : nombreMenu;
    this.ch.detectChanges();
  }

  public seleccionarOpcion(campoControl: string, valorId: any): void {
    this.formOrden.get(campoControl)?.setValue(valorId);
    this.formOrden.get(campoControl)?.markAsDirty();
    this.dropdownAbierto = null;
    this.ch.detectChanges();
  }

  public obtenerNombreSeleccionado(campoControl: string, lista: any[], campoId: string, campoNombre: string): string {
    const valorActual = this.formOrden.get(campoControl)?.value;
    if (!valorActual || !lista || lista.length === 0) return '';
    const encontrado = lista.find(item => Number(item[campoId]) === Number(valorActual));
    if (!encontrado) return '';

    const nombreBase = encontrado[campoNombre] || encontrado['Name'] || encontrado['name'] || '';
    const apellido   = encontrado['Paternal'] || encontrado['paternal'] || '';
    return `${nombreBase} ${apellido}`.trim();
  }

  @HostListener('document:click', ['$event'])
  public cerrarMenusAlHacerClicFuera(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.custom-dropdown-container')) {
      this.dropdownAbierto = null;
      this.ch.detectChanges();
    }
  }

  public adjustTextareaHeight(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = (textarea.scrollHeight + 2) + 'px';
    }
  }

  private adjustTextareaFromElement(el: HTMLTextAreaElement): void {
    if (el) {
      el.style.height = 'auto';
      el.style.height = (el.scrollHeight + 2) + 'px';
    }
  }

  private crearFormOrden(): void {
    this.formOrden = this.fb.group({
      id_type_orders:       ['', Validators.required],
      id_area:              ['', Validators.required],
      id_departaments:      ['', Validators.required],
      id_cat_machines:      ['', Validators.required],
      id_machines:          ['', Validators.required],
      id_employee:          [''],
      delivery_date:        [''],
      id_users:             [''],
      problem_description:  ['', Validators.required],
      conclusion:           ['', Validators.required],
      id_type_maintenances: ['', Validators.required],
      id_priority:          ['', Validators.required],
      order_folio:          ['ORD-GEN-M']
    });
  }

  private async verificarPermisosDesdeApi(): Promise<void> {
    try {
      const respuesta: any = await this.usuarios.obtenerPermisosUsuarioActual().toPromise();
      const permisos: string[] = respuesta?.permisos || [];
      const rolUsuario = Number(respuesta?.id_rol_users || 1);

      this.usuarioSesion   = respuesta;
      this.esAdminOTecnico = (rolUsuario === 2 || rolUsuario === 3);
      this.puedeEditar     = this.esAdminOTecnico || permisos.includes('editar_orden');

      if ((this.pkOrden !== null && !this.puedeEditar) || this.esOrdenFinalizadaOCancelada) {
        this.formOrden.disable();
      } else {
        this.formOrden.enable();
      }
    } catch (error) {
      this.puedeEditar = false;
      if (this.pkOrden === null) {
        this.formOrden.enable();
      }
    } finally {
      this.ch.detectChanges();
    }
  }

  private aplicarDatosUsuarioSesion(): void {
    if (this.esAdminOTecnico || this.pkOrden !== null || !this.usuarioSesion) return;

    const idDepartamento = Number(this.usuarioSesion.id_departament || 0);
    const idEmpleado     = Number(this.usuarioSesion.id_employee || 0);

    if (idEmpleado && !this.listaEmpleados.some(e => Number(e.id_employee) === idEmpleado)) {
      this.listaEmpleados.push({
        id_employee: idEmpleado,
        Name:        this.usuarioSesion.nombre_empleado || ''
      });
    }

    this.formOrden.patchValue({
      id_departaments: idDepartamento || '',
      id_employee:     idEmpleado || ''
    }, { emitEvent: false });

    if (idDepartamento) {
      this.cargarTiposOrdenPorDepartamento(idDepartamento);
    }
  }

  private async cargarCategoriasPorArea(limpiarSeleccion: boolean = true, areaExplicita: number | null = null): Promise<void> {
    const idArea = Number(areaExplicita ?? this.formOrden.get('id_area')?.value ?? 0);

    if (limpiarSeleccion) {
      this.formOrden.get('id_cat_machines')?.setValue('', { emitEvent: false });
      this.formOrden.get('id_machines')?.setValue('', { emitEvent: false });
      this.listaMaquinas = [];
    }

    if (!idArea) {
      this.listacatalogoMaquina = [];
      this.ch.detectChanges();
      return;
    }

    try {
      const respuesta: any = await this.ordenes.obtenerCategoriasMaquinaPorArea(idArea).toPromise();
      const datos = respuesta?.categorias || [];
      this.listacatalogoMaquina = Array.isArray(datos) ? datos : [];
    } catch (error) {
      this.listacatalogoMaquina = [];
    } finally {
      this.ch.detectChanges();
    }
  }

  private cargarMaquinasFiltradas(limpiarSeleccion: boolean = true): void {
    const idArea       = this.formOrden.get('id_area')?.value;
    const idCatMaquina = this.formOrden.get('id_cat_machines')?.value;

    if (!idArea || !idCatMaquina) {
      this.listaMaquinas = [];
      if (limpiarSeleccion) {
        this.formOrden.get('id_machines')?.setValue('', { emitEvent: false });
      }
      return;
    }

    this.ordenes.obtenerMaquinasPorAreaYCategoria(idArea, idCatMaquina).toPromise().then(
      (respuesta: any) => {
        const datos = respuesta?.listamaquinas || respuesta?.maquinas || respuesta?.data || respuesta;
        this.listaMaquinas = Array.isArray(datos) ? datos : [];
        if (limpiarSeleccion) {
          this.formOrden.get('id_machines')?.setValue('', { emitEvent: false });
        }
        this.ch.detectChanges();
      },
      error => {
        this.listaMaquinas = [];
        this.ch.detectChanges();
      }
    );
  }

  private cargarEmpleadosFiltrados(limpiarSeleccion: boolean = true): void {
    const idDepartamento = this.formOrden.get('id_departaments')?.value;

    if (!idDepartamento) {
      this.listaEmpleados = [];
      if (limpiarSeleccion) {
        this.formOrden.get('id_employee')?.setValue('');
      }
      return;
    }

    if (limpiarSeleccion) {
      this.formOrden.get('id_employee')?.setValue('');
    }

    this.ordenes.obtenerEmpleadosPorDepartamento(idDepartamento).toPromise().then(
      (respuesta: any) => {
        const datos = respuesta?.listaempleados || respuesta?.empleados;
        this.listaEmpleados = Array.isArray(datos) ? datos : [];
        this.ch.detectChanges();
      },
      error => {
        this.listaEmpleados = [];
        this.ch.detectChanges();
      }
    );
  }

  private cargarUsuariosFiltrados(limpiarSeleccion: boolean = true): void {
    const idDepartamento = this.formOrden.get('id_departaments')?.value;

    if (!idDepartamento) {
      this.listaUsuarios = [];
      if (limpiarSeleccion) {
        this.formOrden.get('id_users')?.setValue('');
      }
      return;
    }

    if (limpiarSeleccion) {
      this.formOrden.get('id_users')?.setValue('');
    }

    this.ordenes.obtenerUsuariosPorDepartamento(idDepartamento).toPromise().then(
      (respuesta: any) => {
        const datos = respuesta?.listausuarios || respuesta?.usuarios;
        this.listaUsuarios = Array.isArray(datos) ? datos : [];
        this.ch.detectChanges();
      },
      error => {
        this.listaUsuarios = [];
        this.ch.detectChanges();
      }
    );
  }

  private async cargarTiposOrdenPorDepartamento(idDepartamento: number, conservarSeleccion: boolean = false): Promise<void> {
    if (!idDepartamento) return;

    try {
      const respuesta: any = await this.ordenes.obtenerTiposOrdenPorDepartamento(idDepartamento).toPromise();
      const datos = respuesta?.tipos_orden || [];
      this.listatipoOrden = Array.isArray(datos) ? datos : [];

      if (this.listatipoOrden.length === 1) {
        this.formOrden.get('id_type_orders')?.setValue(this.listatipoOrden[0].id_type_orders, { emitEvent: false });
        this.tipoOrdenBloqueado = true;
      } else {
        this.tipoOrdenBloqueado = false;
        if (!conservarSeleccion) {
          const valorActual = Number(this.formOrden.get('id_type_orders')?.value || 0);
          const sigueValido = this.listatipoOrden.some(t => Number(t.id_type_orders) === valorActual);

          if (!sigueValido) {
            const mantenimientoGeneral = this.listatipoOrden.find(t => Number(t.id_type_orders) === 3);
            const valorPorDefecto = (!this.esAdminOTecnico && mantenimientoGeneral)
              ? mantenimientoGeneral.id_type_orders
              : '';
            this.formOrden.get('id_type_orders')?.setValue(valorPorDefecto, { emitEvent: false });
          }
        }
      }

      if (!conservarSeleccion) {
        this.aplicarAreaSegunTipoOrden(true);
      }

      this.actualizarValidadoresPorTipoOrden();
      this.ch.detectChanges();
    } catch (error) {
      this.tipoOrdenBloqueado = false;
    }
  }

  public async obtenerDetalleOrden(pkOrden: number): Promise<void> {
    if (!pkOrden || String(pkOrden) === 'undefined') {
      console.warn('Advertencia: ID de orden inválido.');
      return;
    }

    try {
      const respuesta: any = await this.ordenes.obtenerDetalleOrden(pkOrden).toPromise();
      const orden = respuesta.orden || respuesta;
      const evidencias = respuesta.evidencias || [];
      this.idStatusOrder = Number(orden.id_status_order || orden.id_cat_status_order || 0);

      const asignados = respuesta.usuariosAsignados || orden?.usuariosAsignados || [];

      if (Array.isArray(asignados)) {
        this.usuariosAsignados = asignados.map((u: any) => typeof u === 'string' ? u : (u.Name || u.name || ''));
      } else {
        this.usuariosAsignados = [];
      }

      const idArea       = orden.id_area || orden.id_areas;
      const idCatMaquina = orden.id_cat_machines || orden.id_cat_machine || orden.id_catalogo_maquina;

      if (idArea) {
        await this.cargarCategoriasPorArea(false, Number(idArea));
      }

      if (idArea && idCatMaquina) {
        try {
          const res: any = await this.ordenes.obtenerMaquinasPorAreaYCategoria(idArea, idCatMaquina).toPromise();
          const datos = res?.listamaquinas || res?.maquinas || res?.data || res;
          this.listaMaquinas = Array.isArray(datos) ? datos : [];
        } catch (error) {
          this.listaMaquinas = [];
        }
      }

      const idDepartamento = orden.id_departaments || orden.id_departament;

      if (idDepartamento) {
        try {
          const [resEmp, resUsr]: any = await Promise.all([
            this.ordenes.obtenerEmpleadosPorDepartamento(idDepartamento).toPromise(),
            this.ordenes.obtenerUsuariosPorDepartamento(idDepartamento).toPromise()
          ]);
          const datosEmp = resEmp?.listaempleados || resEmp?.empleados || resEmp?.data || resEmp;
          const datosUsr = resUsr?.listausuarios || resUsr?.usuarios || resUsr?.data || resUsr;

          this.listaEmpleados = Array.isArray(datosEmp) ? datosEmp : [];
          this.listaUsuarios  = Array.isArray(datosUsr) ? datosUsr : [];
        } catch (error) {
          this.listaEmpleados = [];
          this.listaUsuarios  = [];
        }
      }

      if (orden.id_employee && !this.listaEmpleados.some(e => Number(e.id_employee) === Number(orden.id_employee))) {
        if (orden.usuario) {
          this.listaEmpleados.push({
            id_employee: orden.id_employee,
            Name: orden.usuario
          });
        }
      }

      this.formOrden.patchValue({
        id_area:              idArea || '',
        id_type_orders:       orden.id_type_orders,
        id_cat_machines:      idCatMaquina || '',
        id_machines:          orden.id_machines || '',
        id_priority:          orden.id_priority,
        id_employee:          orden.id_employee,
        delivery_date:        orden.delivery_date ? String(orden.delivery_date).substring(0, 10) : '',
        id_users:             orden.id_users || '',
        id_departaments:      orden.id_departaments,
        id_type_maintenances: orden.id_type_maintenances,
        problem_description:  orden.problem_description,
        conclusion:           orden.conclusion
      }, { emitEvent: false });

      this.aplicarAreaSegunTipoOrden(false);
      this.actualizarValidadoresPorTipoOrden();

      if (this.esOrdenFinalizadaOCancelada || !this.puedeEditar) {
        this.formOrden.disable({ emitEvent: false });
      } else {
        this.formOrden.enable({ emitEvent: false });
      }

      const baseStorageUrl = api.replace(/\/api\/?$/, '');

      this.images = Array.isArray(evidencias) ? evidencias.map((img: any) => {
        const rutaRelativa = img.url_evidence_image || img.url || '';
        const urlFinal = rutaRelativa.startsWith('http') || rutaRelativa.startsWith('data:')
          ? rutaRelativa
          : `${baseStorageUrl}/storage/${rutaRelativa.replace(/^\/?storage\//, '')}`;

        return {
          id_eviden_order: img.id_eviden_order || 0,
          url_evidence_image: urlFinal,
          nombreArchivo: rutaRelativa.split('/').pop() || 'Evidencia_Guardada.jpg',
          tamanoTexto: 'Sincronizado',
          progreso: 100
        };
      }) : [];

      this.ch.detectChanges();

      setTimeout(() => {
        if (this.problemTextarea && this.problemTextarea.nativeElement) {
          this.adjustTextareaFromElement(this.problemTextarea.nativeElement);
        }
      }, 50);

    } catch (error) {
      console.error('Error al obtener detalle de orden:', error);
      this.messages.mensajeGenerico('Error al obtener el detalle de la orden', 'error');
    }
  }

  public async obtenerRecursosRegistroOrden(): Promise<void> {
    const respuesta: any = await this.ordenes.obtenerRecursosRegistroOrden().toPromise();
    const recursos = respuesta?.recursos || respuesta;

    this.listaAreas               = Array.isArray(recursos?.listaareas)
      ? recursos.listaareas.filter((a: any) => Number(a.id_area) !== 0)
      : [];
    this.listaMaquinas            = [];
    this.listaDepartamentos       = Array.isArray(recursos?.listadepartamentos) ? recursos.listadepartamentos : [];
    this.listaEmpleados           = [];
    this.listaUsuarios            = [];
    this.listatipoMantenimiento   = Array.isArray(recursos?.listatipomantenimiento) ? recursos.listatipomantenimiento : [];
    this.listatipoOrden           = Array.isArray(recursos?.listatipoorden) ? recursos.listatipoorden : [];
    this.listaprioridadOrden      = Array.isArray(recursos?.listaprioridadorden) ? recursos.listaprioridadorden : [];
    this.listacatalogoMaquinaBase = Array.isArray(recursos?.listacatalogomaquina) ? recursos.listacatalogomaquina : [];
    this.listacatalogoMaquina     = [];

    if (this.pkOrden === null && this.listatipoOrden.length === 1) {
      this.formOrden.get('id_type_orders')?.setValue(this.listatipoOrden[0].id_type_orders, { emitEvent: false });
      this.tipoOrdenBloqueado = true;
      this.aplicarAreaSegunTipoOrden(true);
    } else {
      this.tipoOrdenBloqueado = false;
    }

    this.actualizarValidadoresPorTipoOrden();
    this.ch.detectChanges();
  }

  // --- Handlers Drag & Drop ---
  protected onDragOver(event: DragEvent): void {
    if (this.esOrdenFinalizadaOCancelada) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  protected onDragLeave(event: DragEvent): void {
    if (this.esOrdenFinalizadaOCancelada) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  protected onDrop(event: DragEvent): void {
    if (this.esOrdenFinalizadaOCancelada) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.procesarArchivos(Array.from(event.dataTransfer.files));
    }
  }

  protected onFileSelected(event: any): void {
    if ((this.pkOrden !== null && !this.puedeEditar) || this.esOrdenFinalizadaOCancelada) return;
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      this.procesarArchivos(Array.from(selectedFiles));
    }
    event.target.value = '';
  }

  private procesarArchivos(archivos: File[]): void {
    for (let file of archivos) {
      if (!file.type.startsWith('image/')) continue;

      this.files.push(file);

      const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' Mb';
      const reader = new FileReader();

      reader.onload = (e: any) => {
        const nuevaImagen = {
          id_eviden_order: 0,
          url_evidence_image: e.target.result,
          nombreArchivo: file.name,
          tamanoTexto: fileSizeMb,
          progreso: 0
        };

        this.images.push(nuevaImagen);
        this.ch.detectChanges();

        const interval = setInterval(() => {
          nuevaImagen.progreso += 10;
          this.ch.detectChanges();

          if (nuevaImagen.progreso >= 100) {
            clearInterval(interval);
            nuevaImagen.progreso = 100;
            this.ch.detectChanges();
            this.messages.mensajeGenerico(`Se subió con éxito tu imagen "${file.name}"`, 'success', 'Archivo Adjuntado');
          }
        }, 60);
      };

      reader.readAsDataURL(file);
    }
  }

  protected eliminarEvidenciaOrden(index: number, id_eviden_order: number): void {
    if ((this.pkOrden !== null && !this.puedeEditar) || this.esOrdenFinalizadaOCancelada) return;

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de eliminar la evidencia del orden?', 'question', 'Eliminar evidencia'
    ).then(res => {
      if (!res.isConfirmed) return;

      if (!id_eviden_order || id_eviden_order === 0) {
        this.images.splice(index, 1);
        this.files.splice(index, 1);
        this.ch.detectChanges();
        return;
      }

      this.messages.mensajeEsperar();
      this.ordenes.eliminarEvidenciaOrden(id_eviden_order).toPromise().then(
        (respuesta: any) => {
          const idDetalle = respuesta?.pkOrden || respuesta?.id_order || this.pkOrden;

          if (idDetalle) {
            this.obtenerDetalleOrden(idDetalle).then(() => {
              this.images.splice(index, 1);
              this.files.splice(index, 1);
              this.ch.detectChanges();
              this.messages.cerrarMensajes();
            });
          } else {
            this.images.splice(index, 1);
            this.ch.detectChanges();
            this.messages.cerrarMensajes();
          }
        },
        error => {
          console.error('Error al eliminar evidencia:', error);
          this.messages.mensajeGenerico('Ocurrió un error al eliminar la evidencia.', 'error');
        }
      );
    });
  }

  protected registrarOrden(): void {
    if (this.formOrden.invalid) {
      this.messages.mensajeGenerico('Aún hay campos vacíos o inválidos.', 'info', 'Campos requeridos');
      return;
    }

    this.messages.mensajeConfirmacionCustom('¿Está seguro de registrar la orden con evidencias?', 'question', 'Registrar orden'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const formData = new FormData();
      Object.keys(this.formOrden.value).forEach(key => {
        const valor = this.formOrden.value[key];
        if (valor !== null && valor !== undefined && valor !== '') {
          formData.append(key, valor);
        }
      });

      this.files.forEach(file => {
        formData.append('images[]', file);
      });

      this.ordenes.registrarOrden(formData).toPromise().then(
        (respuesta: any) => {
          const targetId = respuesta?.pkOrden || respuesta?.id_order;
          if (targetId) {
            this.obtenerDetalleOrden(targetId).then(() => {
              this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
            });
          } else {
            this.messages.mensajeGenerico(respuesta?.mensaje || 'Registrado con éxito', 'success');
          }
          this.modal.cerrarModal();
        },
        error => {
          console.error(error);
          this.messages.mensajeGenerico('Ocurrió un error al registrar la orden', 'error');
        }
      );
    });
  }

  protected actualizarOrden(): void {
    if (!this.puedeEditar || this.esOrdenFinalizadaOCancelada) {
      this.messages.mensajeGenerico('La orden está finalizada o no cuentas con los permisos necesarios.', 'error', 'Acceso denegado');
      return;
    }

    if (this.formOrden.invalid) {
      this.messages.mensajeGenerico('Aún hay campos vacíos o que no cumplen con la estructura correcta.', 'info', 'Los campos requeridos están marcados con un *'
      );
      return;
    }

    this.messages.mensajeConfirmacionCustom('¿Está seguro de continuar con la actualización del orden?', 'question', 'Actualizar orden'
    ).then(res => {
      if (!res.isConfirmed) return;

      this.messages.mensajeEsperar();

      const formData = new FormData();
      Object.keys(this.formOrden.value).forEach(key => {
        const valor = this.formOrden.value[key];
        if (valor !== null && valor !== undefined && valor !== '') {
          formData.append(key, valor);
        }
      });

      formData.append('pkOrden', String(this.pkOrden));

      if (this.files && this.files.length > 0) {
        this.files.forEach(file => {
          formData.append('images[]', file);
        });
      }

      this.ordenes.actualizarOrden(formData).subscribe({
        next: (respuesta: any) => {
          const id = respuesta?.pkOrden || respuesta?.id_order || this.pkOrden;
          if (!id) {
            this.messages.mensajeGenerico('No se pudo obtener el ID del orden.', 'error');
            return;
          }

          this.obtenerDetalleOrden(id).then(() => {
            this.messages.mensajeGenerico(respuesta.mensajes, 'success', respuesta.title);
          });
        },
        error: (error) => {
          const mensajeTexto = error?.error?.mensaje || 'Ocurrió un error al actualizar el orden.';
          const tituloTexto = error?.error?.title || 'Acceso denegado';
          this.messages.mensajeGenerico(mensajeTexto, 'error', tituloTexto);
        }
      });
    });
  }

  protected abrirAsignar(): void {
    if (!this.puedeEditar || this.esOrdenFinalizadaOCancelada) return;

    this.modal.abrirModalConComponente(AsignarOrden, {
      pkOrden: this.pkOrden,
      folio: `ORD-${this.pkOrden}`,
      onAsignacionExitosa: () => {
        setTimeout(() => {
          this.obtenerDetalleOrden(this.pkOrden).then(() => {
            this.ch.detectChanges();
          });
        }, 0);
      }
    }, 'md-modal');
  }

  protected abrirPreviewImagen(url: string): void {
    this.imagenSeleccionadaZoom = url;
    this.ch.detectChanges();
  }

  protected cerrarPreviewImagen(): void {
    this.imagenSeleccionadaZoom = null;
    this.ch.detectChanges();
  }

  get cambiosForm(): boolean {
    return this.formOrden.dirty || this.files.length > 0;
  }

  public cerrarModal(): void {
    if (!this.cambiosForm) {
      this.modal.cerrarModal();
      return;
    }

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de cerrar sin guardar cambios?', 'question', 'Cancelar registro'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.modal.cerrarModal();
    });
  }
}
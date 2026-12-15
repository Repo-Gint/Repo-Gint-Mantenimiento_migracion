import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AreasService } from '../../../../services/api/areas/areas';
import { ModalService } from '../../../../services/modal/modal';
import { RegistrarArea } from '../registrar-area/registrar-area';
import { MessagesService } from '../../../../services/messages/messages';
// Ajusta la ruta si tabla-catalogo-global está en otra subcarpeta de components
import { Paginacion, TablaCatalogoGlobal } from '../../../../components/tabla-catalogo-global/tabla-catalogo-global';

@Component({
    selector: 'app-consulta-areas',
    imports: [CommonModule, FormsModule, TablaCatalogoGlobal],
    standalone: true,
    templateUrl: './consulta-areas.html',
    styleUrl: './consulta-areas.css',
})
export class ConsultaAreas {
    @ViewChild(TablaCatalogoGlobal) tablaGlobal!: TablaCatalogoGlobal;

    protected datosTabla: any[] = [];
    protected datosPaginados: any[] = [];
    protected paginadorAreas: any = null;

    protected filtroEstado: string = 'todos';
    private ultimaPaginacion: Paginacion = { page: 1, perPage: 5, search: '' };
    private cargaInicialCompleta: boolean = false;

    constructor(
        private modal: ModalService,
        private areas: AreasService,
        private messages: MessagesService,
        private ch: ChangeDetectorRef
    ) { }

    // Este método lo dispara automáticamente <app-tabla-catalogo-global> al iniciar, buscar, paginar o refrescar
    public async onConsultar(evento: { paginacion: Paginacion; mostrarLoader: boolean }): Promise<void> {
        this.ultimaPaginacion = evento.paginacion;

        if (evento.mostrarLoader && !this.cargaInicialCompleta) {
            this.messages.mensajeEsperar();
        }

        try {
            const respuesta: any = await this.areas.obtenerListaAreas().toPromise();
            this.datosTabla = respuesta.areas || [];
            this.procesarYEmpaquetarDatos();
        } catch (error) {
            if (evento.mostrarLoader) {
                this.messages.mensajeGenerico('Error al obtener información de Áreas', 'error');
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

    // Filtra en cliente y construye el objeto paginador que espera <app-tabla-catalogo-global>
    private procesarYEmpaquetarDatos(): void {
        let resultado = [...this.datosTabla];

        // 1. Filtro de texto proveniente del BuscadorGlobal interno
        const query = this.ultimaPaginacion.search?.toLowerCase().trim() || '';
        if (query !== '') {
            resultado = resultado.filter((item: any) =>
                item.area?.toLowerCase().includes(query) ||
                item.acronym?.toLowerCase().includes(query) ||
                item.color?.toLowerCase().includes(query)
            );
        }

        // 2. Filtro de estado (Todos / Activos / Inactivos)
        if (this.filtroEstado === 'activos') {
            resultado = resultado.filter((item: any) =>
                Number(item.active) === 1 || item.active === true || String(item.estado).toLowerCase() === 'activo'
            );
        } else if (this.filtroEstado === 'inactivos') {
            resultado = resultado.filter((item: any) =>
                Number(item.active) === 0 || item.active === false || String(item.estado).toLowerCase() === 'inactivo'
            );
        }

        // 3. Cálculo de paginación compatible con el formato Laravel de TablaCatalogoGlobal
        const total = resultado.length;
        const perPage = this.ultimaPaginacion.perPage || 5;
        const lastPage = Math.ceil(total / perPage) || 1;
        const currentPage = Math.min(this.ultimaPaginacion.page, lastPage);

        const inicio = (currentPage - 1) * perPage;
        const fin = inicio + perPage;

        this.paginadorAreas = {
            data: resultado.slice(inicio, fin),
            current_page: currentPage,
            last_page: lastPage,
            total: total
        };
    }

    protected cambiarStatus(area: any): void {
        const estaActivo = Number(area.active) === 1 || area.active === true || String(area.estado).toLowerCase() === 'activo';
        const accion = estaActivo ? 'inactivar' : 'activar';
        const titulo = estaActivo ? 'Inactivar área' : 'Activar área';

        this.messages.mensajeConfirmacionCustom(
            `¿Está seguro de ${accion} el área?`,
            'question',
            titulo
        ).then(res => {
            if (!res.isConfirmed) return;

            this.messages.mensajeEsperar();
            this.areas.cambiarStatusArea(area.id_area).subscribe({
                next: (respuesta) => {
                    area.active = estaActivo ? 0 : 1;
                    this.tablaGlobal?.refrescar();
                    this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
                },
                error: () => {
                    this.messages.mensajeGenerico(
                        'Error al cambiar el estado del área',
                        'error',
                        'Error'
                    );
                }
            });
        });
    }

    public abrirModalRegistrarArea(pkArea: number): void {
        const data: any = { pkArea: pkArea };
        this.modal.abrirModalConComponente(RegistrarArea, data, 'md-modal');
    }
}
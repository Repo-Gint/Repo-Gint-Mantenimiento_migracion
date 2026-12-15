import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { AreasService } from '../../../../services/api/areas/areas';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
    selector: 'app-registrar-area',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal],
    templateUrl: './registrar-area.html',
    styleUrl: './registrar-area.css',
})
export class RegistrarArea extends BaseFormModal implements OnInit {
    @Input() pkArea: any = null;

    protected form!: FormGroup;
    protected etiquetasCampos: { [key: string]: string } = {
        area: 'Área',
        acronym: 'Abreviatura (Acronym)',
        color: 'Color'
    };

    constructor(
        private ch: ChangeDetectorRef,
        private fb: FormBuilder,
        private messages: MessagesService,
        private areas: AreasService
    ) {
        super();
    }

    async ngOnInit(): Promise<void> {
        this.messages.mensajeEsperar();
        this.crearFormAreas();
        if (this.pkArea != null) await this.obtenerDetalleArea(this.pkArea);
        this.messages.cerrarMensajes();
    }

    protected crearFormAreas(): void {
        this.form = this.fb.group({
            area: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9 -]+$')]],
            acronym: [null, [Validators.required, Validators.pattern('^[a-zA-ZáéíóúÁÉÍÓÚñÑ -]+$')]],
            color: [null, [Validators.required, Validators.pattern('^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$')]],
        });
    }

    protected seleccionarColor(colorHex: string): void {
        this.form.get('color')?.setValue(colorHex);
        this.form.get('color')?.markAsTouched();
        this.form.get('color')?.markAsDirty();
    }

    public async obtenerDetalleArea(pkArea: number): Promise<void> {
        const respuesta: any = await this.areas.obtenerDetalleArea(pkArea).toPromise();
        const area = respuesta.area;
        this.form.patchValue({
            area: area.area,
            acronym: area.acronym,
            color: area.color
        });
    }

    protected registrarArea(): void {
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
            '¿Está seguro de continuar con el registro del área?',
            'question',
            'Registrar área'
        ).then(res => {
            if (!res.isConfirmed) return;
            this.messages.mensajeEsperar();

            this.areas.registrarArea(this.form.value).toPromise().then(
                respuesta => {
                    this.pkArea = respuesta.pkArea;
                    this.form.markAsPristine();
                    this.ch.markForCheck();

                    this.obtenerDetalleArea(respuesta.pkArea).then(() => {
                        this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
                    });
                },
                () => this.messages.mensajeGenerico('Error al registrar el área', 'error')
            );
        });
    }

    protected actualizarArea(): void {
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
            '¿Está seguro de continuar con la actualización del área?',
            'question',
            'Actualizar área'
        ).then(res => {
            if (!res.isConfirmed) return;
            this.messages.mensajeEsperar();

            const data = { pkArea: this.pkArea, area: this.form.value };

            this.areas.actualizarArea(data).toPromise().then(
                respuesta => {
                    this.form.markAsPristine();
                    this.obtenerDetalleArea(this.pkArea).then(() => {
                        this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
                    });
                },
                () => this.messages.mensajeGenerico('Error al actualizar el área', 'error')
            );
        });
    }
}
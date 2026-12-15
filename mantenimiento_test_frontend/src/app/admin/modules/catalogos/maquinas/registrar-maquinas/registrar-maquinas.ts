import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessagesService } from '../../../../services/messages/messages';
import { MaquinasService } from '../../../../services/api/maquinas/maquinas';
import { ModalFormularioGlobal } from '../../../../components/modal-formulario-global/modal-formulario-global';
import { SelectorFlipGlobal } from '../../../../components/selector-flip-global/selector-flip-global';
import { BaseFormModal } from '../../../../components/base-form-modal.ts/base-form-modal.ts';


@Component({
  selector: 'app-registrar-maquinas',
  imports: [CommonModule, ReactiveFormsModule, ModalFormularioGlobal, SelectorFlipGlobal],
  standalone: true,
  templateUrl: './registrar-maquinas.html',
  styleUrl: './registrar-maquinas.css',
})
export class RegistrarMaquinas extends BaseFormModal implements OnInit {
  @Input() pkMaquina: any = null;

  protected form!: FormGroup;
  protected listaAreas: any[] = [];
  protected listacatalogoMaquina: any[] = [];

  protected etiquetasCampos: { [key: string]: string } = {
    id_area: 'Área',
    id_cat_machines: 'Catálogo de Máquina',
    machines: 'Máquina',
    brand: 'Marca',
    model: 'Modelo',
    serial: 'Número de serie',
    year: 'Año',
    weight: 'Peso (kg)',
    voltaje: 'Voltaje (V)',
    amperage: 'Amperaje (A)',
    frequency: 'Frecuencia (Hz)',
    kva: 'KVA'
  };

  constructor(
    private ch:       ChangeDetectorRef,
    private fb:       FormBuilder,
    private messages: MessagesService,
    private maquinas: MaquinasService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    this.messages.mensajeEsperar();

    this.crearFormMaquinas();
    await this.obtenerRecursosRegistroMaquina();

    if (this.pkMaquina != null) {
      await this.obtenerDetalleMaquina(this.pkMaquina);
    }

    this.messages.cerrarMensajes();
  }

  protected crearFormMaquinas(): void {
    this.form = this.fb.group({
      id_area:         ['',   [Validators.required]],
      id_cat_machines: ['',   [Validators.required]],
      machines:        [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s./-]+$')]],
      brand:           [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s./-]+$')]],
      model:           [null, [Validators.required, Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s./-]+$')]],
      serial:          [null, [Validators.pattern('^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\\s./-]+$')]],
      year:            [null, [Validators.required, Validators.pattern('^[0-9]{4}$')]],
      weight:          [null, [Validators.pattern('^[0-9]+(\\.[0-9]+)?$')]],
      voltaje:         [null, [Validators.required, Validators.pattern('^[0-9]+(\\.[0-9]+)?$')]],
      amperage:        [null, [Validators.required, Validators.pattern('^[0-9]+(\\.[0-9]+)?$')]],
      frequency:       [null, [Validators.required, Validators.pattern('^[0-9]+(\\.[0-9]+)?$')]],
      kva:             [null, [Validators.required, Validators.pattern('^[0-9]+(\\.[0-9]+)?$')]],
    });
  }

  public async obtenerRecursosRegistroMaquina(): Promise<void> {
    try {
      const respuesta: any = await this.maquinas.obtenerRecursosRegistroMaquina().toPromise();
      this.listaAreas           = respuesta.recursos.listaareas || [];
      this.listacatalogoMaquina = respuesta.recursos.listacatalogomaquina || [];
      this.ch.detectChanges();
    } catch (error) {
      this.messages.mensajeGenerico('Error al cargar catálogos de maquinaria', 'error');
    }
  }

  public async obtenerDetalleMaquina(pkMaquina: number): Promise<void> {
    const respuesta: any = await this.maquinas.obtenerDetalleMaquina(pkMaquina).toPromise();
    const maquina = respuesta.maquinas;

    this.form.patchValue({
      id_area:         maquina.id_area,
      id_cat_machines: maquina.id_cat_machines,
      machines:        maquina.machines,
      brand:           maquina.brand,
      model:           maquina.model,
      year:            maquina.year,
      serial:          maquina.serial,
      weight:          maquina.weight,
      voltaje:         maquina.voltaje,
      amperage:        maquina.amperage,
      frequency:       maquina.frequency,
      kva:             maquina.kva
    });
  }

  protected registrarMaquina(): void {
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
      '¿Está seguro de continuar con el registro de la máquina?',
      'question',
      'Registrar máquina'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      this.maquinas.registrarMaquina(this.form.value).toPromise().then(
        respuesta => {
          this.pkMaquina = respuesta.pkMaquina;
          this.form.markAsPristine();
          this.ch.markForCheck();

          this.obtenerDetalleMaquina(respuesta.pkMaquina).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al registrar la máquina', 'error')
      );
    });
  }

  protected actualizarMaquina(): void {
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
      '¿Está seguro de continuar con la actualización de la máquina?',
      'question',
      'Actualizar máquina'
    ).then(res => {
      if (!res.isConfirmed) return;
      this.messages.mensajeEsperar();

      const data = {
        pkMaquina: this.pkMaquina,
        maquina: this.form.value
      };

      this.maquinas.actualizarMaquina(data).toPromise().then(
        respuesta => {
          this.form.markAsPristine();
          this.obtenerDetalleMaquina(this.pkMaquina).then(() => {
            this.messages.mensajeGenerico(respuesta.mensaje, 'success', respuesta.title);
          });
        },
        () => this.messages.mensajeGenerico('Error al actualizar la máquina', 'error')
      );
    });
  }
}
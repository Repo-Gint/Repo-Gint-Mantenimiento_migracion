import { Directive, inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ModalService } from '../../services/modal/modal';


@Directive()
export abstract class BaseFormModal {
  protected modal = inject(ModalService);
  protected abstract form: FormGroup;
  protected abstract etiquetasCampos: { [key: string]: string };

  public campoEsInvalido(nombreCampo: string): boolean {
    const control = this.form?.get(nombreCampo);
    return Boolean(control && control.invalid && (control.dirty || control.touched));
  }

  public campoEsValido(nombreCampo: string): boolean {
    const control = this.form?.get(nombreCampo);
    return Boolean(
      control &&
      control.valid &&
      (control.dirty || control.touched) &&
      control.value !== '' &&
      control.value !== null
    );
  }

  public obtenerMensajeError(nombreCampo: string): string {
    const control = this.form?.get(nombreCampo);
    if (!control || !control.errors) return '';

    const etiqueta = this.etiquetasCampos[nombreCampo] || nombreCampo;
    if (control.errors['required']) return `El campo ${etiqueta} es obligatorio.`;
    if (control.errors['email']) return 'Ingresa un correo electrónico válido.';
    if (control.errors['minlength']) {
      return `Mínimo ${control.errors['minlength'].requiredLength} caracteres.`;
    }
    return `El campo ${etiqueta} no es válido.`;
  }

  public obtenerCamposInvalidosTexto(): string {
    if (!this.form) return '';
    return Object.keys(this.form.controls)
      .filter(key => this.form.get(key)?.invalid)
      .map(key => this.etiquetasCampos[key] || key)
      .join(', ');
  }
}
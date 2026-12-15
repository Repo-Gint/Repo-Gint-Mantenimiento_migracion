import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { MessagesService } from '../../services/messages/messages';

export interface EvidenciaItem {
  id_eviden_order?: number;
  url_evidence_image: string;
  nombreArchivo?: string;
  tamanoTexto?: string;
  progreso?: number;
}

@Component({
  selector: 'app-dropzone-evidencias-global',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dropzone-evidencias-global.html',
  styleUrl: './dropzone-evidencias-global.css'
})
export class DropzoneEvidenciasGlobal {
  @Input() titulo: string = 'Evidencias Fotográficas';
  @Input() icono: string = 'bi-images';
  @Input() deshabilitado: boolean = false;
  @Input() maxTamanoMb: number = 50;

  @Input() images: EvidenciaItem[] = [];
  @Output() imagesChange = new EventEmitter<EvidenciaItem[]>();

  @Input() files: File[] = [];
  @Output() filesChange = new EventEmitter<File[]>();

  /** Emite cuando se solicita eliminar una evidencia existente en servidor (id > 0) */
  @Output() eliminarRemota = new EventEmitter<{ index: number; id: number }>();

  public isDragging: boolean = false;
  public imagenSeleccionadaZoom: string | null = null;

  constructor(
    private messages: MessagesService,
    private ch: ChangeDetectorRef
  ) {}

  public onDragOver(event: DragEvent): void {
    if (this.deshabilitado) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  public onDragLeave(event: DragEvent): void {
    if (this.deshabilitado) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  public onDrop(event: DragEvent): void {
    if (this.deshabilitado) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.procesarArchivos(Array.from(event.dataTransfer.files));
    }
  }

  public onFileSelected(event: any): void {
    if (this.deshabilitado) return;
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      this.procesarArchivos(Array.from(selectedFiles));
    }
    event.target.value = '';
  }

  private procesarArchivos(archivos: File[]): void {
    for (const file of archivos) {
      if (!file.type.startsWith('image/')) continue;

      this.files.push(file);
      this.filesChange.emit(this.files);

      const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' Mb';
      const reader = new FileReader();

      reader.onload = (e: any) => {
        const nuevaImagen: EvidenciaItem = {
          id_eviden_order: 0,
          url_evidence_image: e.target.result,
          nombreArchivo: file.name,
          tamanoTexto: fileSizeMb,
          progreso: 0
        };

        this.images.push(nuevaImagen);
        this.imagesChange.emit(this.images);
        this.ch.detectChanges();

        const interval = setInterval(() => {
          nuevaImagen.progreso = (nuevaImagen.progreso || 0) + 10;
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

  public solicitarEliminar(index: number, idEvidencia: number = 0): void {
    if (this.deshabilitado) return;

    this.messages.mensajeConfirmacionCustom(
      '¿Está seguro de eliminar esta evidencia?',
      'question',
      'Eliminar evidencia'
    ).then(res => {
      if (!res.isConfirmed) return;

      if (!idEvidencia || idEvidencia === 0) {
        this.images.splice(index, 1);
        this.files.splice(index, 1);
        this.imagesChange.emit(this.images);
        this.filesChange.emit(this.files);
        this.ch.detectChanges();
      } else {
        this.eliminarRemota.emit({ index, id: idEvidencia });
      }
    });
  }

  public abrirPreviewImagen(url: string): void {
    this.imagenSeleccionadaZoom = url;
    this.ch.detectChanges();
  }

  public cerrarPreviewImagen(): void {
    this.imagenSeleccionadaZoom = null;
    this.ch.detectChanges();
  }
}
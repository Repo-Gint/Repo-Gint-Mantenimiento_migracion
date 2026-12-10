import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { fromEvent, merge, Subscription, timer } from 'rxjs';
import { startWith, switchMap } from 'rxjs/operators';
import { UsuariosService } from '../api/usuarios/usuarios';
import { MessagesService } from '../messages/messages';

@Injectable({
  providedIn: 'root',
})
export class Inactivity implements OnDestroy {
  private actividadSub?: Subscription;
  private expirando = false;

  // 2 minutos en milisegundos (cambia a 1 * 60 * 1000 si lo prefieres en 1 minuto)
  private readonly TIEMPO_INACTIVIDAD_MS = 2 * 60 * 1000;

  constructor(
    private ngZone: NgZone,
    private router: Router,
    private usuariosService: UsuariosService,
    private messages: MessagesService
  ) {}

  public iniciarVigilancia(): void {
    this.detenerVigilancia();
    this.expirando = false;

    this.ngZone.runOutsideAngular(() => {
      const eventosUsuario$ = merge(
        fromEvent(document, 'mousemove'),
        fromEvent(document, 'mousedown'),
        fromEvent(document, 'keydown'),
        fromEvent(document, 'touchstart'),
        fromEvent(document, 'scroll', { passive: true })
      );

      this.actividadSub = eventosUsuario$
        .pipe(
          startWith(null),
          switchMap(() => timer(this.TIEMPO_INACTIVIDAD_MS))
        )
        .subscribe(() => {
          this.ngZone.run(() => this.cerrarPorInactividad());
        });
    });
  }

  public detenerVigilancia(): void {
    this.actividadSub?.unsubscribe();
    this.actividadSub = undefined;
  }

  private cerrarPorInactividad(): void {
    if (this.expirando) return;
    this.expirando = true;
    this.detenerVigilancia();

    const token = localStorage.getItem('token_orden_gitlatam');

    const finalizarYMostrarModal = () => {
      localStorage.clear();
      this.router.navigate(['/login']).then(() => {
        this.messages.mensajeGenerico(
          'Tu sesión expiró por inactividad',
          'warning',
          'Sesión expirada'
        );
      });
    };

    if (token) {
      this.usuariosService.cerrarSesion().subscribe({
        next: () => finalizarYMostrarModal(),
        error: () => finalizarYMostrarModal(),
      });
    } else {
      finalizarYMostrarModal();
    }
  }

  ngOnDestroy(): void {
    this.detenerVigilancia();
  }
}
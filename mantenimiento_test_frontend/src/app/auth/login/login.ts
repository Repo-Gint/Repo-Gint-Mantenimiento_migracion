import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MessagesService } from '../../admin/services/messages/messages';
import { LoginService } from '../services/login/login';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit, OnDestroy {
  @ViewChild('sceneContainer', { static: true }) sceneContainer!: ElementRef<HTMLElement>;

  protected formLogin!: FormGroup;
  protected mostrarPassword: boolean = false;
  private rafId: number | null = null;

  constructor(
    private fb:           FormBuilder,
    private loginService: LoginService,
    private router:       Router,
    private messages:     MessagesService
  ) {}

  ngOnInit(): void {
    this.crearFormLogin();
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);

    this.rafId = requestAnimationFrame(() => {
      const el = this.sceneContainer?.nativeElement;
      if (!el) return;

      const { innerWidth, innerHeight } = window;
      const normX = (event.clientX / innerWidth) * 2 - 1;
      const normY = (event.clientY / innerHeight) * 2 - 1;

      const rotateY = normX * 6;
      const rotateX = -normY * 6;
      const bgShiftX = -normX * 22;
      const bgShiftY = -normY * 22;

      el.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
      el.style.setProperty('--bg-x', `${bgShiftX.toFixed(1)}px`);
      el.style.setProperty('--bg-y', `${bgShiftY.toFixed(1)}px`);
      el.style.setProperty('--glow-x', `${event.clientX}px`);
      el.style.setProperty('--glow-y', `${event.clientY}px`);
    });
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    const el = this.sceneContainer?.nativeElement;
    if (!el) return;

    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--bg-x', '0px');
    el.style.setProperty('--bg-y', '0px');
  }

  private crearFormLogin(): void {
    this.formLogin = this.fb.group({
      busines_mail: [
        null,
        [
          Validators.required,
          Validators.email,
          Validators.pattern('[a-zA-Zá-úÁ-Ú0-9 .,-_:@#$%&+{}()?¿!¡\n]*'),
        ],
      ],
      password: [
        null,
        [
          Validators.required,
          Validators.pattern('[a-zA-Zá-úÁ-Ú0-9 .,-_:@#$%&+{}()?¿!¡\n]*'),
        ],
      ],
    });
  }

  protected toggleMostrarPassword(): void {
    this.mostrarPassword = !this.mostrarPassword;
  }

  protected iniciarSesion(): void {
    if (this.formLogin.invalid) {
      this.messages.mensajeGenerico('Aún hay campos vacíos o que no cumplen con la estructura correcta',
        'info', 'Los campos requeridos están marcados con un *');
      return;
    }

    const credenciales: any = {
      busines_mail: this.formLogin.value.busines_mail,
      password: this.formLogin.value.password,
    };

    this.messages.mensajeEsperar();

    this.loginService
      .login(credenciales)
      .toPromise()
      .then(
        (respuesta: any) => {
          if (respuesta.success === 204 || respuesta.success === false) {
            this.messages.mensajeGenerico(respuesta.mensaje, 'warning', respuesta.title);
            return;
          }

          if (respuesta.token) {
            localStorage.setItem('token_orden_gitlatam', respuesta.token);
          }

          this.messages.cerrarMensajes();
          this.router.navigate(['/']);
        },

        (error) => {
          this.messages.cerrarMensajes();
          this.messages.mensajeGenerico('Ocurrio un error al Iniciar Sesión', 'error');
        }
      );
  }

  ngOnDestroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }
}
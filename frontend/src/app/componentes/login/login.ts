import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, required, email } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiChambaFast } from '../../servicios/puerto-api';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private api = inject(ApiChambaFast, { optional: true });
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  readonly mensaje = signal('');
  readonly modelo = signal({ correo: '', contrasena: '' });
  readonly formulario = form(
    this.modelo,
    (p) => {
      required(p.correo, { message: 'Completa el campo correo.' });
      required(p.contrasena, { message: 'Completa el campo contraseña.' });
      email(p.correo, { message: 'Ingresa un correo válido.' });
    },
    {
      submission: {
        action: async () => {
          await this.iniciarSesion();
        },
        onInvalid: (campo) => {
          const error = campo().errorSummary()[0];
          this.mensaje.set(error?.message ?? 'Revisa los datos del formulario.');
          error?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  async iniciarSesion(): Promise<void> {
    if (!this.api) {
      this.mensaje.set('La integración con FastAPI todavía no está configurada.');
      return;
    }
    this.mensaje.set('');
    try {
      const respuesta = await this.api.login(this.modelo().correo.trim(), this.modelo().contrasena);
      const guardado = this.ruta.snapshot.queryParamMap.get('destino');
      const destinoGuardado =
        guardado && guardado.startsWith('/') && !guardado.startsWith('//') ? guardado : null;
      const destino =
        destinoGuardado ??
        (respuesta.usuario.rol === 'empresa'
          ? '/mis-ofertas'
          : respuesta.usuario.rol === 'admin'
            ? '/administracion'
            : '/mis-postulaciones');
      await this.router.navigateByUrl(destino);
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    }
  }
}

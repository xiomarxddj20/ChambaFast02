import { Component, inject, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  form,
  required,
  minLength,
  maxLength,
  validate,
  email,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ApiChambaFast } from '../../servicios/puerto-api';
import { RegistroDatos } from '../../modelos/chambafast';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {
  private api = inject(ApiChambaFast, { optional: true });
  private router = inject(Router);
  readonly mensaje = signal('');
  readonly modelo = signal({
    nombre: '',
    apellido: '',
    correo: '',
    telefono: '',
    tipoUsuario: '',
    contrasena: '',
    confirmarContrasena: '',
  });
  readonly formulario = form(
    this.modelo,
    (p) => {
      required(p.nombre, { message: 'Completa el campo nombre.' });
      minLength(p.nombre, 2, { message: 'El campo nombre debe tener al menos 2 caracteres.' });
      maxLength(p.nombre, 80, { message: 'El campo nombre no puede superar 80 caracteres.' });
      validate(p.nombre, ({ value }) =>
        value().trim().length >= 2
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo nombre con al menos 2 caracteres válidos.',
            },
      );
      required(p.apellido, { message: 'Completa el campo apellido.' });
      minLength(p.apellido, 2, { message: 'El campo apellido debe tener al menos 2 caracteres.' });
      maxLength(p.apellido, 80, { message: 'El campo apellido no puede superar 80 caracteres.' });
      validate(p.apellido, ({ value }) =>
        value().trim().length >= 2
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo apellido con al menos 2 caracteres válidos.',
            },
      );
      required(p.correo, { message: 'Completa el campo correo.' });
      required(p.telefono, { message: 'Completa el campo teléfono.' });
      minLength(p.telefono, 7, { message: 'El campo teléfono debe tener al menos 7 caracteres.' });
      maxLength(p.telefono, 15, { message: 'El campo teléfono no puede superar 15 caracteres.' });
      validate(p.telefono, ({ value }) =>
        value().trim().length >= 7
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo teléfono con al menos 7 caracteres válidos.',
            },
      );
      required(p.tipoUsuario, { message: 'Completa el campo perfil.' });
      required(p.contrasena, { message: 'Completa el campo contraseña.' });
      minLength(p.contrasena, 8, {
        message: 'El campo contraseña debe tener al menos 8 caracteres.',
      });
      maxLength(p.contrasena, 64, {
        message: 'El campo contraseña no puede superar 64 caracteres.',
      });
      required(p.confirmarContrasena, { message: 'Completa el campo confirmación de contraseña.' });
      email(p.correo, { message: 'Ingresa un correo válido.' });
      validate(p.tipoUsuario, ({ value }) =>
        ['postulante', 'empresa'].includes(value())
          ? undefined
          : { kind: 'rol', message: 'Selecciona un perfil válido.' },
      );
      validate(p.confirmarContrasena, ({ value, valueOf }) =>
        value() === valueOf(p.contrasena)
          ? undefined
          : { kind: 'noCoincide', message: 'Las contraseñas no coinciden.' },
      );
    },
    {
      submission: {
        action: async () => {
          await this.registrarUsuario();
        },
        onInvalid: (campo) => {
          const error = campo().errorSummary()[0];
          this.mensaje.set(error?.message ?? 'Revisa los datos del formulario.');
          error?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  async registrarUsuario(): Promise<void> {
    const { nombre, apellido, correo, telefono, tipoUsuario, contrasena } = this.modelo();
    if (tipoUsuario !== 'postulante' && tipoUsuario !== 'empresa') return;
    if (!this.api) {
      this.mensaje.set('La integración con FastAPI todavía no está configurada.');
      return;
    }

    const datos: RegistroDatos = {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      correo: correo.trim(),
      telefono: telefono.trim(),
      rol: tipoUsuario,
      contrasena: contrasena,
    };
    this.mensaje.set('');
    try {
      const respuesta = await this.api.registrar(datos);
      await this.router.navigate([
        respuesta.usuario.rol === 'empresa' ? '/mis-ofertas' : '/mis-postulaciones',
      ]);
    } catch (error) {
      this.mensaje.set(
        error instanceof Error ? error.message : 'No se pudo completar el registro.',
      );
    }
  }
}

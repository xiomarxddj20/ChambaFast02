import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiChambaFast } from '../../servicios/puerto-api';

@Component({
  selector: 'app-postular',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './postular.html',
  styleUrl: './postular.css',
})
export class Postular {
  private api = inject(ApiChambaFast, { optional: true });
  private ruta = inject(ActivatedRoute);
  private router = inject(Router);
  readonly mensaje = signal('');
  readonly modelo = signal({ mensajePostulacion: '' });
  readonly formulario = form(
    this.modelo,
    (p) => {
      maxLength(p.mensajePostulacion, 1200, {
        message: 'El campo mensaje no puede superar 1200 caracteres.',
      });
    },
    {
      submission: {
        action: async () => {
          await this.enviar();
        },
        onInvalid: (campo) => {
          const error = campo().errorSummary()[0];
          this.mensaje.set(error?.message ?? 'Revisa los datos del formulario.');
          error?.fieldTree().focusBoundControl();
        },
      },
    },
  );
  get ofertaId(): number {
    return Number(this.ruta.snapshot.paramMap.get('id'));
  }
  async enviar(): Promise<void> {
    if (!Number.isInteger(this.ofertaId) || this.ofertaId < 1) {
      this.mensaje.set('Oferta no válida.');
      return;
    }
    if (!this.api) {
      this.mensaje.set('Pendiente integrar con FastAPI.');
      return;
    }
    this.mensaje.set('');
    try {
      await this.api.postular(this.ofertaId, this.modelo().mensajePostulacion);
      await this.router.navigate(['/mis-postulaciones']);
    } catch (error) {
      this.mensaje.set(
        error instanceof Error ? error.message : 'No se pudo enviar la postulación.',
      );
    }
  }
}

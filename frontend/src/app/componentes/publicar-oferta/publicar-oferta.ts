import { ChangeDetectorRef, Component, inject, signal, OnInit } from '@angular/core';
import {
  FormField,
  FormRoot,
  form,
  required,
  minLength,
  maxLength,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiChambaFast } from '../../servicios/puerto-api';
import { OfertaDatos } from '../../modelos/chambafast';

@Component({
  selector: 'app-publicar-oferta',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './publicar-oferta.html',
  styleUrl: './publicar-oferta.css',
})
export class PublicarOferta implements OnInit {
  private api = inject(ApiChambaFast, { optional: true });
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private detector = inject(ChangeDetectorRef);
  editandoId: number | null = null;
  readonly mensaje = signal('');
  readonly oferta = signal<OfertaDatos>({
    cargo: '',
    empresa: '',
    categoria: 'Administración',
    descripcion: '',
    requisitos: '',
    ubicacion: '',
    modalidad: 'Presencial',
    salario: '',
  });
  readonly formulario = form(
    this.oferta,
    (p) => {
      required(p.cargo, { message: 'Completa el campo cargo.' });
      minLength(p.cargo, 3, { message: 'El campo cargo debe tener al menos 3 caracteres.' });
      maxLength(p.cargo, 120, { message: 'El campo cargo no puede superar 120 caracteres.' });
      validate(p.cargo, ({ value }) =>
        value().trim().length >= 3
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo cargo con al menos 3 caracteres válidos.',
            },
      );
      required(p.empresa, { message: 'Completa el campo empresa.' });
      minLength(p.empresa, 2, { message: 'El campo empresa debe tener al menos 2 caracteres.' });
      maxLength(p.empresa, 120, { message: 'El campo empresa no puede superar 120 caracteres.' });
      validate(p.empresa, ({ value }) =>
        value().trim().length >= 2
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo empresa con al menos 2 caracteres válidos.',
            },
      );
      required(p.categoria, { message: 'Completa el campo categoría.' });
      required(p.ubicacion, { message: 'Completa el campo ubicación.' });
      minLength(p.ubicacion, 2, {
        message: 'El campo ubicación debe tener al menos 2 caracteres.',
      });
      maxLength(p.ubicacion, 120, {
        message: 'El campo ubicación no puede superar 120 caracteres.',
      });
      validate(p.ubicacion, ({ value }) =>
        value().trim().length >= 2
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo ubicación con al menos 2 caracteres válidos.',
            },
      );
      required(p.modalidad, { message: 'Completa el campo modalidad.' });
      maxLength(p.salario, 100, { message: 'El campo salario no puede superar 100 caracteres.' });
      required(p.descripcion, { message: 'Completa el campo descripción.' });
      minLength(p.descripcion, 15, {
        message: 'El campo descripción debe tener al menos 15 caracteres.',
      });
      maxLength(p.descripcion, 4000, {
        message: 'El campo descripción no puede superar 4000 caracteres.',
      });
      validate(p.descripcion, ({ value }) =>
        value().trim().length >= 15
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo descripción con al menos 15 caracteres válidos.',
            },
      );
      required(p.requisitos, { message: 'Completa el campo requisitos.' });
      minLength(p.requisitos, 10, {
        message: 'El campo requisitos debe tener al menos 10 caracteres.',
      });
      maxLength(p.requisitos, 4000, {
        message: 'El campo requisitos no puede superar 4000 caracteres.',
      });
      validate(p.requisitos, ({ value }) =>
        value().trim().length >= 10
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo requisitos con al menos 10 caracteres válidos.',
            },
      );
    },
    {
      submission: {
        action: async () => {
          await this.publicar();
        },
        onInvalid: (campo) => {
          const error = campo().errorSummary()[0];
          this.mensaje.set(error?.message ?? 'Revisa los datos del formulario.');
          error?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  async ngOnInit(): Promise<void> {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;
    this.editandoId = id;
    if (!this.api) return;
    try {
      const actual = await this.api.detalleOferta(id);
      this.oferta.set({
        cargo: actual.cargo,
        empresa: actual.empresa,
        categoria: actual.categoria,
        descripcion: actual.descripcion,
        requisitos: actual.requisitos,
        ubicacion: actual.ubicacion,
        modalidad: actual.modalidad,
        salario: actual.salario,
      });
    } catch {
      this.mensaje.set('No se pudo cargar la oferta para editar.');
    } finally {
      this.detector.markForCheck();
    }
  }

  async publicar(): Promise<void> {
    if (!this.api) {
      this.mensaje.set('Pendiente integrar con FastAPI.');
      return;
    }
    this.mensaje.set('');
    try {
      if (this.editandoId) await this.api.actualizarOferta(this.editandoId, this.oferta());
      else await this.api.crearOferta(this.oferta());
      await this.router.navigate(['/mis-ofertas']);
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No se pudo guardar la oferta.');
    }
  }
}

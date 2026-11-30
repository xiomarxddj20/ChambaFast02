import { Component, inject, signal, OnInit } from '@angular/core';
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
import { EmprendimientoDatos } from '../../modelos/chambafast';

@Component({
  selector: 'app-publicar-emprendimiento',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './publicar-emprendimiento.html',
  styleUrl: './publicar-emprendimiento.css',
})
export class PublicarEmprendimiento implements OnInit {
  private api = inject(ApiChambaFast, { optional: true });
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  editandoId: number | null = null;
  readonly mensaje = signal('');
  readonly negocio = signal<EmprendimientoDatos>({
    nombre: '',
    categoria: 'Alimentos',
    descripcion: '',
    ubicacion: '',
    tipo: 'Productos',
    contacto: '',
  });
  readonly formulario = form(
    this.negocio,
    (p) => {
      required(p.nombre, { message: 'Completa el campo nombre.' });
      minLength(p.nombre, 2, { message: 'El campo nombre debe tener al menos 2 caracteres.' });
      maxLength(p.nombre, 120, { message: 'El campo nombre no puede superar 120 caracteres.' });
      validate(p.nombre, ({ value }) =>
        value().trim().length >= 2
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo nombre con al menos 2 caracteres válidos.',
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
      required(p.tipo, { message: 'Completa el campo tipo.' });
      required(p.contacto, { message: 'Completa el campo contacto.' });
      minLength(p.contacto, 5, { message: 'El campo contacto debe tener al menos 5 caracteres.' });
      maxLength(p.contacto, 120, { message: 'El campo contacto no puede superar 120 caracteres.' });
      validate(p.contacto, ({ value }) =>
        value().trim().length >= 5
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo contacto con al menos 5 caracteres válidos.',
            },
      );
      required(p.descripcion, { message: 'Completa el campo descripción.' });
      minLength(p.descripcion, 15, {
        message: 'El campo descripción debe tener al menos 15 caracteres.',
      });
      maxLength(p.descripcion, 2500, {
        message: 'El campo descripción no puede superar 2500 caracteres.',
      });
      validate(p.descripcion, ({ value }) =>
        value().trim().length >= 15
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo descripción con al menos 15 caracteres válidos.',
            },
      );
    },
    {
      submission: {
        action: async () => {
          await this.guardar();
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
      const actual = await this.api.detalleEmprendimiento(id);
      this.negocio.set({
        nombre: actual.nombre,
        categoria: actual.categoria,
        descripcion: actual.descripcion,
        ubicacion: actual.ubicacion,
        tipo: actual.tipo,
        contacto: actual.contacto,
      });
    } catch {
      this.mensaje.set('No se pudo cargar el emprendimiento.');
    }
  }
  async guardar(): Promise<void> {
    if (!this.api) {
      this.mensaje.set('Pendiente integrar con FastAPI.');
      return;
    }
    this.mensaje.set('');
    try {
      if (this.editandoId) await this.api.actualizarEmprendimiento(this.editandoId, this.negocio());
      else await this.api.crearEmprendimiento(this.negocio());
      await this.router.navigate(['/mis-emprendimientos']);
    } catch (error) {
      this.mensaje.set(
        error instanceof Error ? error.message : 'No se pudo guardar el emprendimiento.',
      );
    }
  }
}

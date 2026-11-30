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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiChambaFast } from '../../servicios/puerto-api';
import { Articulo, ArticuloDatos, Emprendimiento, Usuario } from '../../modelos/chambafast';

@Component({
  selector: 'app-detalle-emprendimiento',
  standalone: true,
  imports: [FormRoot, FormField, RouterLink],
  templateUrl: './detalle-emprendimiento.html',
  styleUrl: './detalle-emprendimiento.css',
})
export class DetalleEmprendimiento implements OnInit {
  private api = inject(ApiChambaFast, { optional: true });
  private route = inject(ActivatedRoute);
  private detector = inject(ChangeDetectorRef);
  negocio: Emprendimiento | null = null;
  productos: Articulo[] = [];
  usuario: Usuario | null = null;
  readonly mensaje = signal('');
  readonly articulo = signal<ArticuloDatos>({
    nombre: '',
    tipo: 'producto',
    descripcion: '',
    precio: '',
  });
  readonly formulario = form(
    this.articulo,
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
      required(p.tipo, { message: 'Completa el campo tipo.' });
      required(p.descripcion, { message: 'Completa el campo descripción.' });
      minLength(p.descripcion, 5, {
        message: 'El campo descripción debe tener al menos 5 caracteres.',
      });
      maxLength(p.descripcion, 2000, {
        message: 'El campo descripción no puede superar 2000 caracteres.',
      });
      validate(p.descripcion, ({ value }) =>
        value().trim().length >= 5
          ? undefined
          : {
              kind: 'texto',
              message: 'Completa el campo descripción con al menos 5 caracteres válidos.',
            },
      );
      maxLength(p.precio, 80, { message: 'El campo precio no puede superar 80 caracteres.' });
    },
    {
      submission: {
        action: async () => {
          await this.guardarArticulo();
        },
        onInvalid: (campo) => {
          const error = campo().errorSummary()[0];
          this.mensaje.set(error?.message ?? 'Revisa los datos del formulario.');
          error?.fieldTree().focusBoundControl();
        },
      },
    },
  );
  mostrandoFormulario = false;
  editandoArticuloId: number | null = null;
  get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }
  get esPropietario(): boolean {
    return (
      !!this.negocio &&
      !!this.usuario &&
      (this.usuario.rol === 'admin' ||
        (this.usuario.rol === 'empresa' && this.usuario.id === this.negocio.usuario_id))
    );
  }
  ngOnInit(): void {
    void this.cargar();
  }
  async cargar(): Promise<void> {
    if (!this.api) {
      this.mensaje.set('Pendiente integrar con FastAPI.');
      return;
    }
    try {
      this.negocio = await this.api.detalleEmprendimiento(this.id);
      this.productos = await this.api.productosDeEmprendimiento(this.id);
      this.usuario = await this.api.usuarioActual();
    } catch {
      this.mensaje.set('No se pudo cargar el emprendimiento.');
    }
  }
  editarArticulo(producto: Articulo): void {
    this.editandoArticuloId = producto.id;
    this.articulo.set({
      nombre: producto.nombre,
      tipo: producto.tipo,
      descripcion: producto.descripcion,
      precio: producto.precio,
    });
    this.formulario().reset();
    this.mensaje.set('');
    this.mostrandoFormulario = true;
  }
  nuevoArticulo(): void {
    this.editandoArticuloId = null;
    this.articulo.set({ nombre: '', tipo: 'producto', descripcion: '', precio: '' });
    this.formulario().reset();
    this.mensaje.set('');
    this.mostrandoFormulario = true;
  }
  async guardarArticulo(): Promise<void> {
    if (!this.api || !this.esPropietario || !this.negocio) return;
    this.mensaje.set('');
    try {
      if (this.editandoArticuloId)
        await this.api.editarProducto(this.editandoArticuloId, this.articulo());
      else await this.api.crearProducto(this.negocio.id, this.articulo());
      this.mostrandoFormulario = false;
      this.editandoArticuloId = null;
      this.productos = await this.api.productosDeEmprendimiento(this.negocio.id);
    } catch {
      this.mensaje.set('No se pudo guardar el producto o servicio.');
    } finally {
      this.detector.markForCheck();
    }
  }
  async ocultar(id: number): Promise<void> {
    if (!this.api || !this.esPropietario || !this.negocio) return;
    try {
      await this.api.ocultarProducto(id);
      this.productos = await this.api.productosDeEmprendimiento(this.negocio.id);
    } catch {
      this.mensaje.set('No se pudo ocultar el artículo.');
    }
  }
}

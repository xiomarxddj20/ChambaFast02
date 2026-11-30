import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login } from './login';
import { submit } from '@angular/forms/signals';
import { provideRouter } from '@angular/router';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('valida correo y contraseña antes del envío', async () => {
    component.modelo.set({ correo: 'incorrecto', contrasena: '' });
    expect(await submit(component.formulario)).toBe(false);
    expect(component.formulario.correo().invalid()).toBe(true);
    expect(component.formulario.contrasena().invalid()).toBe(true);
    expect(component.mensaje()).toBeTruthy();
  });

  it('sincroniza el campo de correo con la señal', async () => {
    const campo = fixture.nativeElement.querySelector('#correo') as HTMLInputElement;
    campo.value = 'ana@example.com';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(component.modelo().correo).toBe('ana@example.com');
    component.formulario.correo().value.set('otro@example.com');
    await fixture.whenStable();
    expect(campo.value).toBe('otro@example.com');
  });
});

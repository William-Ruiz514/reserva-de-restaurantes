import { Component, computed, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';

@Component({
  selector: 'app-formulario',
  imports: [ReactiveFormsModule],
  templateUrl: './formulario.html',
})
export class Formulario {
  // Definición de los campos: { key, label, type, placeholder?, options?, pattern?, patternMsg?, min? }
  fields = input<any[]>([]);

  // true mientras se envían los datos: bloquea el botón y muestra "Guardando..."
  guardando = input<boolean>(false);

  // Salida: avisa a la página cuando se presiona Guardar (con los datos del formulario)
  submitForm = output<any>();

  // Salida: avisa cada vez que el usuario cambia algo (sirve para mostrar el total en vivo)
  valueChange = output<any>();

  // Crea el FormGroup cada vez que cambia fields()
  form = computed(() => {
    const group: Record<string, FormControl> = {};

    this.fields().forEach((field) => {
      const validators: ValidatorFn[] = [Validators.required]; // todos los campos son requeridos
      if (field.type === 'email') validators.push(Validators.email);
      if (field.pattern) validators.push(Validators.pattern(field.pattern)); // ej. teléfono
      if (field.min !== undefined) validators.push(Validators.min(field.min)); // ej. precio > 0
      group[field.key] = new FormControl(field.value ?? '', validators);
    });

    return new FormGroup(group);
  });

  onSubmit() {
    const currentForm = this.form();
    if (currentForm.valid) {
      this.submitForm.emit(currentForm.value);
    }
  }

  emitirCambio() {
    this.valueChange.emit(this.form().getRawValue());
  }

  mensajeError(key: string): string {
    const control = this.form().get(key);
    if (control?.hasError('required')) return 'Este campo es requerido.';
    if (control?.hasError('email')) return 'Escribe un correo válido.';
    if (control?.hasError('pattern')) {
      return this.fields().find((f) => f.key === key)?.patternMsg ?? 'El formato no es válido.';
    }
    if (control?.hasError('min')) return `El valor mínimo es ${control.getError('min').min}.`;
    return 'Valor no válido.';
  }
}

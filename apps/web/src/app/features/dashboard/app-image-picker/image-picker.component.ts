import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-image-picker',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatDialogModule],
  templateUrl: './image-picker.component.html',
  styleUrls: ['./image-picker.component.scss']
})
export class ImagePickerComponent {
  @Input() aspectRatio = 1;
  @Output() imageSelected = new EventEmitter<File>();

  readonly previewUrl = signal<string | null>(null);

  constructor(private dialog: MatDialog) {}

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    // aquí abres el diálogo de crop con el file
    // ... (ver siguiente paso)
  }

  clear() {
    if (this.previewUrl()?.startsWith('blob:')) URL.revokeObjectURL(this.previewUrl()!);
    this.previewUrl.set(null);
    this.imageSelected.emit(undefined as any);
  }
}

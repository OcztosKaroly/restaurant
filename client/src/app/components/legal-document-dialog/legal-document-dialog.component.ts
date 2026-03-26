import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface LegalDocumentSection {
  heading?: string;
  paragraphs: string[];
}

export interface LegalDocumentDialogData {
  title: string;
  sections: LegalDocumentSection[];
}

@Component({
  selector: 'app-legal-document-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './legal-document-dialog.component.html',
  styleUrl: './legal-document-dialog.component.scss',
})
export class LegalDocumentDialogComponent {
  constructor(
    private readonly dialogRef: MatDialogRef<LegalDocumentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: LegalDocumentDialogData
  ) {}

  close() {
    this.dialogRef.close();
  }
}

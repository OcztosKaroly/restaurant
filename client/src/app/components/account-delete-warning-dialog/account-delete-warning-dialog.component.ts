import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface AccountDeleteWarningDialogData {
  title: string;
  message: string;
  consequences: string[];
}

@Component({
  selector: 'app-account-delete-warning-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './account-delete-warning-dialog.component.html',
  styleUrl: './account-delete-warning-dialog.component.scss',
})
export class AccountDeleteWarningDialogComponent {
  constructor(
    private readonly dialogRef: MatDialogRef<AccountDeleteWarningDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public readonly data: AccountDeleteWarningDialogData
  ) {}

  cancel() {
    this.dialogRef.close(false);
  }

  confirmDelete() {
    this.dialogRef.close(true);
  }
}

import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { EmployeeApiService } from '../services/employee-api.service';
import { Employee } from '../services/employee.model';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.css']
})
export class ReportsComponent implements OnInit {

  private readonly api = inject(EmployeeApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  // Open on the current month so the report is populated straight away
  selectedMonth  = String(new Date().getMonth() + 1).padStart(2, '0');
  selectedYear   = String(new Date().getFullYear());
  selectedStatus = '';
  submitted      = true;
  loading        = false;
  apiError       = '';

  private allEmployees: Employee[] = [];

  readonly months = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ];

  readonly years = [0, 1, 2].map(n => String(new Date().getFullYear() - n));

  ngOnInit(): void {
    const cached = localStorage.getItem('employees');
    if (cached) { this.allEmployees = JSON.parse(cached); }

    this.api.getAll().subscribe({
      next: employees => {
        this.allEmployees = employees;
        if (employees.length > 0) { localStorage.setItem('employees', JSON.stringify(employees)); }
        this.cdr.detectChanges();
      },
      error: () => {
        if (!this.allEmployees.length) {
          this.apiError = 'API offline — no cached data available.';
        }
        this.cdr.detectChanges();
      }
    });
  }

  get filtersSelected(): boolean {
    return !!this.selectedMonth && !!this.selectedYear;
  }

  private get monthEmployees(): Employee[] {
    if (!this.filtersSelected) return [];
    const prefix = `${this.selectedYear}-${this.selectedMonth}`;
    return this.allEmployees.filter(e => e.createdAtUtc?.startsWith(prefix));
  }

  get filteredEmployees(): Employee[] {
    if (!this.selectedStatus) return this.monthEmployees;
    return this.monthEmployees.filter(e => e.status === this.selectedStatus);
  }

  get activeCount(): number {
    return this.monthEmployees.filter(e => e.status === 'Active').length;
  }

  get onLeaveCount(): number {
    return this.monthEmployees.filter(e => e.status === 'On Leave').length;
  }

  get hasSearched(): boolean {
    return this.submitted;
  }

  search(): void {
    this.selectedStatus = '';
    this.submitted = true;
  }

  private get monthLabel(): string {
    return this.months.find(m => m.value === this.selectedMonth)?.label ?? this.selectedMonth;
  }

  private get fileBaseName(): string {
    const suffix = this.selectedStatus ? `-${this.selectedStatus.replace(' ', '')}` : '';
    return `Employee-Report-${this.monthLabel}-${this.selectedYear}${suffix}`;
  }

  private get exportRows(): (string | number)[][] {
    return this.filteredEmployees.map((e, i) => [
      e.id ?? i + 1,
      this.sanitize(e.name),
      this.sanitize(e.email),
      this.sanitize(e.department),
      this.sanitize(e.role),
      this.sanitize(e.experience),
      this.sanitize(e.status),
      (() => { const d = e.createdAtUtc ? new Date(e.createdAtUtc) : null; return (d && !isNaN(d.getTime())) ? d.toLocaleDateString('en-GB') : '—'; })(),
    ]);
  }

  private sanitize(value: string | undefined | null): string {
    if (!value) return '';
    return String(value).replace(/[\r\n]/g, ' ').replace(/^[=+\-@]/, "'$&");
  }

  async downloadPDF(): Promise<void> {
    if (!this.filtersSelected || this.filteredEmployees.length === 0) return;

    const title = `Employee Report — ${this.monthLabel} ${this.selectedYear}`;
    const filename = `${this.fileBaseName}.pdf`;

    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text(title, 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, 14, 22);

    autoTable(doc, {
      startY: 28,
      head: [['#', 'Name', 'Email', 'Department', 'Role', 'Experience', 'Status', 'Join Date']],
      body: this.exportRows,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [37, 99, 235] },
    });

    if (Capacitor.isNativePlatform()) {
      const base64 = doc.output('datauristring').split(',')[1];
      const file = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
      await Share.share({ title, url: file.uri });
    } else {
      doc.save(filename);
    }
  }

  async downloadCSV(): Promise<void> {
    if (!this.filtersSelected || this.filteredEmployees.length === 0) return;

    const headers = ['#', 'Name', 'Email', 'Department', 'Role', 'Experience', 'Status', 'Join Date'];
    const lines = [
      headers.join(','),
      ...this.exportRows.map(row =>
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const csvContent = '﻿' + lines.join('\r\n');
    const filename = `${this.fileBaseName}.csv`;

    if (Capacitor.isNativePlatform()) {
      const bytes = new TextEncoder().encode(csvContent);
      const base64 = btoa(String.fromCharCode(...bytes));
      const file = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
      await Share.share({ title: filename, url: file.uri });
    } else {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      this.triggerDownload(blob, filename);
    }
  }

  async downloadExcel(): Promise<void> {
    if (!this.filtersSelected || this.filteredEmployees.length === 0) return;

    import('xlsx').then(async XLSX => {
      const headers = ['#', 'Name', 'Email', 'Department', 'Role', 'Experience', 'Status', 'Join Date'];
      const data = [headers, ...this.exportRows];
      const ws = XLSX.utils.aoa_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `${this.monthLabel} ${this.selectedYear}`);
      const filename = `${this.fileBaseName}.xlsx`;

      if (Capacitor.isNativePlatform()) {
        const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        const file = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
        await Share.share({ title: filename, url: file.uri });
      } else {
        XLSX.writeFile(wb, filename);
      }
    }).catch(() => {
      alert('Excel export failed. Please try downloading as CSV instead.');
    });
  }

  private triggerDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

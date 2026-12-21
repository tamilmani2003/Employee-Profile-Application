import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { timeout } from 'rxjs/operators';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

import { EmployeeApiService } from '../services/employee-api.service';
import { ToastService } from '../services/toast.service';
import { Employee, CreateEmployeePayload } from '../services/employee.model';

const LS_KEY = 'employees';
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const NAME_MAX_LENGTH = 100;

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employees.component.html',
  styleUrls: ['./employees.component.css']
})
export class EmployeesComponent implements OnInit {

  employees:  Employee[] = [];
  searchText      = '';
  filterStatus    = '';
  filterDepartment = '';
  submitted   = false;
  showModal   = false;
  editMode    = false;
  loading     = false;
  saving      = false;
  apiOnline   = false;
  apiError    = '';
  saveError   = '';
  statusMsg   = '';
  currentId:  number | null = null;
  currentCreatedAt: string | undefined = undefined;
  nextLocalId = 1000;
  activeTab: 'list' | 'add' = 'list';

  showDeleteConfirm = false;
  deleteTarget: Employee | null = null;


  employee: CreateEmployeePayload = this.emptyForm();

  constructor(
    private readonly api:    EmployeeApiService,
    private readonly router: Router,
    private readonly toast:  ToastService,
    private readonly cdr:    ChangeDetectorRef
  ) {}

  ngOnInit(): void { this.loadEmployees(); }

  // ── Load employees — API first, localStorage only if API is truly offline ──

  private loadEmployees(): void {
    this.apiError = '';

    // Show cached data immediately — no skeleton wait
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try {
        this.employees = JSON.parse(raw);
      } catch {
        localStorage.removeItem(LS_KEY);
        this.employees = [];
      }
      this.loading = false;
    } else {
      this.loading = true;
    }

    // Fetch fresh from API in background
    this.api.getAll().subscribe({
      next: (data) => {
        this.employees = data;
        this.apiOnline = true;
        this.loading   = false;
        this.statusMsg = '';

        if (data.length > 0) {
          localStorage.setItem(LS_KEY, JSON.stringify(data));
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.apiOnline = false;
        this.loading   = false;
        this.statusMsg = 'API offline — using local data';

        if (!raw) {
          this.employees = [];
        }
        const max = Math.max(0, ...this.employees.map(e => e.id ?? 0));
        this.nextLocalId = max + 1;

        console.warn('[Employees] API unavailable, using localStorage:', err.message);
        this.cdr.detectChanges();
      }
    });
  }

  // ── Modal ──────────────────────────────────────────────────────────────────

  openAddModal(): void {
    this.editMode  = false;
    this.submitted = false;
    this.currentId = null;
    this.employee  = this.emptyForm();
    this.saveError = '';
    this.showModal = true;
  }

  openAddTab(): void {
    this.editMode  = false;
    this.submitted = false;
    this.currentId = null;
    this.employee  = this.emptyForm();
    this.saveError = '';
    this.activeTab = 'add';
  }

  closeModal(): void {
    this.showModal = false;
    this.submitted = false;
    this.saveError = '';
    this.saving    = false;
  }

  cancelAdd(): void {
    this.activeTab = 'list';
    this.submitted = false;
    this.saveError = '';
    this.employee  = this.emptyForm();
  }

  // ── Add ────────────────────────────────────────────────────────────────────

  addEmployee(): void {
    this.submitted = true;
    if (!this.isFormValid()) return;

    if (!this.employee.image) {
      this.employee.image = this.pickUniqueAvatar();
    }

    // API requires non-empty strings and valid int for performance
    const payload = {
      ...this.employee,
      department:  this.employee.department?.trim()  || 'N/A',
      role:        this.employee.role?.trim()        || 'N/A',
      experience:  this.employee.experience?.trim()  || 'N/A',
      performance: this.employee.performance ?? 0,
    };

    this.submitted = false;
    this.saveError = '';
    this.employee  = this.emptyForm();
    this.activeTab = 'list';
    this.closeModal();

    if (this.apiOnline) {
      this.api.create(payload).pipe(timeout(15000)).subscribe({
        next: (created) => {
          this.employees = [created, ...this.employees];
          localStorage.setItem(LS_KEY, JSON.stringify(this.employees));
          this.toast.success('Employee added successfully!');
          this.cdr.detectChanges();
        },
        error: () => {
          this.toast.error('Failed to save employee. Please try again.');
          this.cdr.detectChanges();
        }
      });
    } else {
      this.toast.warning('Cannot save: API is offline. Please try again when the server is reachable.');
    }
  }

  // ── Edit ───────────────────────────────────────────────────────────────────

  editEmployee(emp: Employee): void {
    this.editMode       = true;
    this.submitted      = false;
    this.currentId      = emp.id ?? null;
    this.currentCreatedAt = emp.createdAtUtc;
    this.saveError      = '';
    this.employee  = {
      name: emp.name, email: emp.email, department: emp.department,
      role: emp.role, experience: emp.experience, status: emp.status,
      performance: emp.performance, salary: emp.salary, image: emp.image
    };
    this.showModal = true;
  }

  updateEmployee(): void {
    this.submitted = true;
    if (!this.isFormValid() || this.currentId === null) return;

    // Optimistic update — apply changes to UI immediately and close modal
    const original = this.employees.find(e => e.id === this.currentId);
    this.employees = this.employees.map(e =>
      e.id === this.currentId ? { ...e, ...this.employee } : e
    );
    this.closeModal();
    this.toast.success('Employee updated successfully!');

    if (this.apiOnline) {
      const isBase64 = this.employee.image?.startsWith('data:');
      const updatePayload = {
        ...this.employee,
        department:  this.employee.department?.trim()  || 'N/A',
        role:        this.employee.role?.trim()        || 'N/A',
        experience:  this.employee.experience?.trim()  || 'N/A',
        performance: this.employee.performance ?? 0,
        image: isBase64 ? (original?.image ?? '') : (this.employee.image ?? ''),
      };
      this.api.update(this.currentId, updatePayload).subscribe({
        next: (updated) => {
          // Replace optimistic entry with full server response (includes updatedAtUtc etc.)
          this.employees = this.employees.map(e => e.id === updated.id ? updated : e);
          this.cdr.detectChanges();
        },
        error: (err) => {
          // Revert to original on failure
          if (original) {
            this.employees = this.employees.map(e => e.id === this.currentId ? original : e);
          }
          this.toast.error('Update failed: ' + err.message);
          this.cdr.detectChanges();
        }
      });
    } else {
      this.saveLocalStorage();
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  deleteEmployee(emp: Employee): void {
    this.deleteTarget = emp;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.deleteTarget = null;
  }

  confirmDelete(): void {
    const emp = this.deleteTarget;
    if (!emp) return;
    this.showDeleteConfirm = false;
    this.deleteTarget = null;

    if (this.apiOnline) {
      this.api.delete(emp.id!).subscribe({
        next: () => {
          this.employees = this.employees.filter(e => e.id !== emp.id);
          this.saveLocalStorage();
          this.toast.success('Employee deleted successfully!');
          this.cdr.detectChanges();
        },
        error: (err) => {
          if (err.status === 404) {
            this.employees = this.employees.filter(e => e.id !== emp.id);
            this.saveLocalStorage();
            this.toast.success('Employee deleted successfully!');
          } else {
            this.toast.error('Delete failed: ' + err.message);
          }
          this.cdr.detectChanges();
        }
      });
    } else {
      this.employees = this.employees.filter(e => e.id !== emp.id);
      this.saveLocalStorage();
      this.toast.success('Employee deleted successfully!');
    }
  }

  // ── View details ───────────────────────────────────────────────────────────

  viewEmployee(emp: Employee): void {
    this.router.navigate(['/employees', emp.id]);
  }

  // ── Image upload ───────────────────────────────────────────────────────────

  onImageSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file || !this.currentId) return;

    this.api.uploadPhoto(this.currentId, file).subscribe({
      next: (res) => { this.employee.image = res.imageUrl; this.cdr.detectChanges(); },
      error: () => { this.saveError = 'Image upload failed. Please try again.'; this.cdr.detectChanges(); }
    });
  }

  // ── Computed ───────────────────────────────────────────────────────────────

  get filteredEmployees(): Employee[] {
    const q = this.searchText.toLowerCase();
    return this.employees.filter(e => {
      const matchesSearch = !q ||
        e.name.toLowerCase().includes(q)       ||
        e.email.toLowerCase().includes(q)      ||
        e.department.toLowerCase().includes(q);
      const matchesStatus = !this.filterStatus || e.status === this.filterStatus;
      const matchesDept   = !this.filterDepartment || e.department === this.filterDepartment;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }

  get uniqueDepartments(): string[] {
    return [...new Set(this.employees.map(e => e.department).filter(Boolean))].sort();
  }

  get nameRequired():    boolean { return this.submitted && !this.employee.name?.trim(); }
  get nameTooLong():     boolean { return this.submitted && !!this.employee.name?.trim() && this.employee.name.trim().length > NAME_MAX_LENGTH; }
  get nameCharCount():   number  { return this.employee.name?.length ?? 0; }
  get emailRequired():   boolean { return this.submitted && !this.employee.email?.trim(); }
  get emailInvalid():    boolean { return this.submitted && !!this.employee.email?.trim() && !EMAIL_REGEX.test(this.employee.email.trim()); }
  get emailDuplicate():  boolean {
    if (!this.submitted || !this.employee.email?.trim()) return false;
    const lower = this.employee.email.trim().toLowerCase();
    return this.employees.some(e => e.email.toLowerCase() === lower && e.id !== this.currentId);
  }

  get activeEmployeesCount():  number { return this.employees.filter(e => e.status === 'Active').length; }
  get onLeaveEmployeesCount(): number { return this.employees.filter(e => e.status === 'On Leave').length; }
  get departmentsCount():      number { return new Set(this.employees.map(e => e.department)).size; }

  // ── Export ─────────────────────────────────────────────────────────────────

  async downloadEmployeePDF(): Promise<void> {
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text('Employee Report', 14, 15);
    doc.setFontSize(10); doc.text('Generated: ' + new Date().toLocaleDateString(), 14, 25);
    autoTable(doc, {
      startY: 35,
      head: [['Name','Department','Role','Experience','Status','Performance']],
      body: this.employees.map(e => [e.name, e.department, e.role, e.experience, e.status, e.performance + '%'])
    });

    if (Capacitor.isNativePlatform()) {
      const base64 = doc.output('datauristring').split(',')[1];
      const file = await Filesystem.writeFile({ path: 'employee-report.pdf', data: base64, directory: Directory.Cache });
      await Share.share({ title: 'Employee Report', url: file.uri });
    } else {
      doc.save('employee-report.pdf');
    }
  }

  async printEmployees(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await this.downloadEmployeePDF();
    } else {
      window.print();
    }
  }

  async exportExcel(): Promise<void> {
    const XLSX = await import('xlsx');
    const data = this.employees.map(e => ({
      Name: e.name, Email: e.email, Department: e.department,
      Role: e.role, Experience: e.experience, Status: e.status,
      Performance: e.performance + '%'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Employees');

    if (Capacitor.isNativePlatform()) {
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const file = await Filesystem.writeFile({ path: 'employees-report.xlsx', data: wbout, directory: Directory.Cache });
      await Share.share({ title: 'Employee Report', url: file.uri });
    } else {
      XLSX.writeFile(wb, 'employees-report.xlsx');
    }
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private saveLocalStorage(): void {
    localStorage.setItem(LS_KEY, JSON.stringify(this.employees));
  }

  private emptyForm(): CreateEmployeePayload {
    return { name:'', email:'', department:'', role:'', experience:'', status:'Active', performance:80, salary: undefined, image:'' };
  }

  private isFormValid(): boolean {
    return !!(
      this.employee.name?.trim()                         &&
      this.employee.name.trim().length <= 100            &&
      this.employee.email?.trim()                        &&
      EMAIL_REGEX.test(this.employee.email.trim())       &&
      !this.emailDuplicate
    );
  }

  getAvatar(emp: Employee): string {
    const name = encodeURIComponent(emp.name?.trim() || 'E');
    const colors = ['2563eb','7c3aed','059669','ea580c','db2777','0891b2'];
    const bg = colors[(emp.name?.charCodeAt(0) ?? 0) % colors.length];
    return `https://ui-avatars.com/api/?name=${name}&background=${bg}&color=fff&size=128&bold=true&rounded=true`;
  }

  private pickUniqueAvatar(): string {
    const name  = encodeURIComponent(this.employee.name.trim() || 'Employee');
    const colors = ['2563eb','7c3aed','059669','ea580c','db2777','0891b2'];
    const bg    = colors[Math.floor(Math.random() * colors.length)];
    return `https://ui-avatars.com/api/?name=${name}&background=${bg}&color=fff&size=128&bold=true&rounded=true`;
  }
}

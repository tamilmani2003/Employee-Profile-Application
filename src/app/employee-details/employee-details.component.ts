import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { timeout, TimeoutError } from 'rxjs';
import { EmployeeApiService } from '../services/employee-api.service';
import { Employee } from '../services/employee.model';

@Component({
  selector: 'app-employee-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-details.component.html',
  styleUrls: ['./employee-details.component.css']
})
export class EmployeeDetailsComponent implements OnInit {

  employee: Employee | null = null;
  loading = true;
  notFound = false;
  errorMsg = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private api: EmployeeApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.notFound = true;
      this.loading = false;
      return;
    }

    // Show instantly from list cache if available, then refresh from API
    this.api.getAll().pipe(timeout(3000)).subscribe({
      next: (employees) => {
        const cached = employees.find(e => e.id === id);
        if (cached) {
          this.employee = cached;
          this.loading = false;
          this.cdr.detectChanges();
        }
        // Always refresh from API in background for latest data
        this.fetchFromApi(id);
      },
      error: () => this.fetchFromApi(id)
    });
  }

  private fetchFromApi(id: number): void {
    if (this.employee) {
      // Already showing cached data — refresh silently
      this.api.getById(id).pipe(timeout(15000)).subscribe({
        next: (emp) => { this.employee = emp; this.cdr.detectChanges(); },
        error: () => { /* cached data still showing — ignore */ }
      });
    } else {
      // No cache — show loading until API responds
      this.api.getById(id).pipe(timeout(15000)).subscribe({
        next: (emp) => {
          this.employee = emp;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.notFound = true;
          this.loading = false;
          this.errorMsg = err instanceof TimeoutError
            ? 'Server is slow to respond. Please try again.'
            : 'Employee not found or server error.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/employees']);
  }

  getAvatar(name: string): string {
    const encoded = encodeURIComponent(name?.trim() || 'E');
    const colors = ['2563eb', '7c3aed', '059669', 'ea580c', 'db2777', '0891b2'];
    const bg = colors[(name?.charCodeAt(0) ?? 0) % colors.length];
    return `https://ui-avatars.com/api/?name=${encoded}&background=${bg}&color=fff&size=140&bold=true&rounded=true`;
  }
}


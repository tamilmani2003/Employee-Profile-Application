import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { EmployeeApiService } from '../services/employee-api.service';
import { Employee } from '../services/employee.model';

@Component({
  selector: 'app-attendance.component',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.css',
})
export class AttendanceComponent implements OnInit {

  currentDate: string = '';
  currentTime: string = '';
  workingHours: string = '0h 00m';

  showAttendanceModal = false;
  attendanceMarked    = false;
  loading             = true;
  showActiveList      = false;
  showLeaveList       = false;

  employees:   Employee[] = [];
  activeList:  Employee[] = [];
  leaveList:   Employee[] = [];

  get activeCount()  { return this.activeList.length;  }
  get leaveCount()   { return this.leaveList.length;   }
  get absentCount()  { return Math.max(0, this.employees.length - this.activeList.length - this.leaveList.length); }
  get totalCount()   { return this.employees.length;   }

  constructor(private api: EmployeeApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.updateDateTime();
    setInterval(() => { this.updateDateTime(); this.cdr.detectChanges(); }, 1000);

    // Show cached data immediately — no skeleton wait
    const raw = localStorage.getItem('employees');
    if (raw) {
      this.setData(JSON.parse(raw));
      this.loading = false;
    }

    // Fetch fresh from API in background
    this.api.getAll().subscribe({
      next: (data) => {
        this.setData(data);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.loading = false; this.cdr.detectChanges(); }
    });
  }

  private setData(data: Employee[]): void {
    this.employees  = data;
    this.activeList = data.filter(e => e.status === 'Active');
    this.leaveList  = data.filter(e => e.status === 'On Leave');
  }

  getAvatar(emp: Employee): string {
    const name = encodeURIComponent(emp.name?.trim() || 'E');
    const colors = ['2563eb','7c3aed','059669','ea580c','db2777','0891b2'];
    const bg = colors[(emp.name?.charCodeAt(0) ?? 0) % colors.length];
    return `https://ui-avatars.com/api/?name=${name}&background=${bg}&color=fff&size=128&bold=true&rounded=true`;
  }

  updateDateTime() {
    const now = new Date();
    this.currentDate = now.toDateString();
    this.currentTime = now.toLocaleTimeString();
    const hours = Math.max(0, now.getHours() - 9);
    const mins  = now.getMinutes();
    this.workingHours = `${hours}h ${mins}m`;
  }

  openAttendanceModal()  { this.showAttendanceModal = true;  }
  closeAttendanceModal() { this.showAttendanceModal = false; }

  markAttendance() {
    this.attendanceMarked = true;
    this.showAttendanceModal = false;
    setTimeout(() => { this.attendanceMarked = false; this.cdr.detectChanges(); }, 3000);
  }
}

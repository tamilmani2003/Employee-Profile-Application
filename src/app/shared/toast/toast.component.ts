import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { ToastService, Toast } from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.css']
})
export class ToastComponent implements OnInit, OnDestroy {

  toasts: Toast[] = [];
  private sub!: Subscription;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  constructor(private toastService: ToastService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.sub = this.toastService.toasts$.subscribe((msg: Toast) => {
      this.toasts = [...this.toasts, msg];
      this.cdr.detectChanges();
      const timer = setTimeout(() => this.dismiss(msg.id), 3000);
      this.timers.set(msg.id, timer);
    });
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id)!);
    this.timers.delete(id);
    this.toasts = this.toasts.filter((t: Toast) => t.id !== id);
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.timers.forEach(t => clearTimeout(t));
    this.timers.clear();
  }
}

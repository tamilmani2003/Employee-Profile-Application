import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})

export class SettingsComponent implements OnInit, OnDestroy {

  darkMode = false;

  saving = false;

  private clockInterval: ReturnType<typeof setInterval> | null = null;

  currentTime: string = '';

  profile = {

    fullName: 'Tamilmani',
    email: 'tamil@gmail.com',
    department: 'Development',
    designation: 'Angular Developer'

  };

  profileImage: string = 'https://ui-avatars.com/api/?name=Tamilmani+Murugan&background=2563eb&color=fff&size=200&bold=true';

  security = {

    currentPassword: '',
    newPassword: ''
       
  };

  notifications = {

    emailNotifications: true,
    attendanceAlerts: true,
    pushNotifications: false

  };

  ngOnInit() {

    const savedTheme = localStorage.getItem('theme');

    if (savedTheme === 'dark') {
      this.darkMode = true;
      document.body.classList.add('dark-theme');
      document.body.classList.remove('dark-mode');
    }

    const savedProfile = localStorage.getItem('profile');
    if (savedProfile) {
      this.profile = JSON.parse(savedProfile);
    }

    const savedImage = localStorage.getItem('profileImage');
    if (savedImage) {
      this.profileImage = savedImage;
    }

    this.updateClock();

    this.clockInterval = setInterval(() => {
      this.updateClock();
    }, 1000);

  }

  ngOnDestroy(): void {
    if (this.clockInterval) clearInterval(this.clockInterval);
  }

  updateClock() {

    const now = new Date();

    this.currentTime =
      now.toLocaleTimeString();

  }

  toggleTheme() {

    this.darkMode = !this.darkMode;

    if (this.darkMode) {

      document.body.classList.add('dark-theme');
      document.body.classList.remove('dark-mode');

      localStorage.setItem(
        'theme',
        'dark'
      );

    }

    else {

      document.body.classList.remove('dark-theme', 'dark-mode');

      localStorage.setItem(
        'theme',
        'light'
      );

    }

  }

  constructor(private router: Router, private toast: ToastService) {}

  logout(): void {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('token');
    localStorage.removeItem('id_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    localStorage.removeItem('ea_auth');
    this.router.navigate(['/login']);
  }

  saveSettings() {

    this.saving = true;

    setTimeout(() => {

      this.saving = false;
      this.toast.success('Settings saved successfully!');

    }, 2000);

  }

  onImageSelected(event: any) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      this.profileImage = reader.result as string;
      // persist image to localStorage so it stays between reloads
      try {
        localStorage.setItem('profileImage', this.profileImage);
      } catch (e) {
        // ignore storage errors
      }
    };
    reader.readAsDataURL(file);
  }

}

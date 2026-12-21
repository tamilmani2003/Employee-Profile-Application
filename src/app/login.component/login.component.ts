import { AfterViewInit, ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { App, URLOpenListenerEvent } from '@capacitor/app';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth.service/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, AfterViewInit, OnDestroy {

  errorMessage = '';
  username = '';
  password = '';
  isLoading = false;
  private codeVerifier = '';

  private readonly WEB_CLIENT_ID = environment.googleClientId;
  private readonly WEB_CLIENT_SECRET = environment.googleClientSecret;
  private readonly REDIRECT_URI = `${window.location.origin}/oauth-callback.html`;
  private urlListener: any = null;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private auth: AuthService
  ) {}

  login(): void {
    this.errorMessage = '';
    this.isLoading = true;
    this.auth.login(this.username, this.password).subscribe({
      next: () => { this.router.navigate(['/dashboard']); },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Invalid email or password. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  ngOnInit(): void {
    if (localStorage.getItem('token')) {
      this.router.navigate(['/dashboard']);
    }
  }

  ngAfterViewInit(): void {
    if (!environment.demoMode && !Capacitor.isNativePlatform()) {
      this.initGoogleSignIn();
    }
  }

  ngOnDestroy(): void {
    this.urlListener?.remove();
  }

  private initGoogleSignIn(): void {
    const google = (window as any).google;
    if (google?.accounts?.id) {
      this.setupGoogleButton(google);
    } else {
      (window as any).onGoogleLibraryLoad = () => {
        this.setupGoogleButton((window as any).google);
      };
    }
  }

  private setupGoogleButton(google: any): void {
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response: any) => this.handleGoogleCredential(response),
      use_fedcm_for_prompt: false,
      auto_select: false
    });
    const container = document.getElementById('hidden-google-btn');
    if (container) {
      google.accounts.id.renderButton(container, { theme: 'outline', size: 'large' });
    }
  }

  private handleGoogleCredential(response: any): void {
    if (!response?.credential) {
      this.errorMessage = 'Google sign-in failed. Please try again.';
      this.cdr.detectChanges();
      return;
    }
    if (!this.storeGoogleSession(response.credential)) {
      this.errorMessage = 'Access denied.';
      this.cdr.detectChanges();
      return;
    }
    this.router.navigate(['/dashboard']);
    this.cdr.detectChanges();
  }

  // Demo build: skip Google and sign in as a sample user
  enterDemo(): void {
    localStorage.setItem('user_email', 'demo.user@example.com');
    localStorage.setItem('user_name', 'Demo User');
    this.login();
  }

  loginWithGoogle(): void {
    this.errorMessage = '';
    if (environment.demoMode) {
      this.enterDemo();
    } else if (Capacitor.isNativePlatform()) {
      this.loginWithGoogleAndroid();
    } else {
      this.loginWithGoogleWeb();
    }
  }

  private generateCodeVerifier(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  private async generateCodeChallenge(verifier: string): Promise<string> {
    const data = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  private async loginWithGoogleAndroid(): Promise<void> {
    try {
      this.codeVerifier = this.generateCodeVerifier();
      const codeChallenge = await this.generateCodeChallenge(this.codeVerifier);

      const params = new URLSearchParams({
        response_type: 'code',
        client_id: this.WEB_CLIENT_ID,
        redirect_uri: this.REDIRECT_URI,
        scope: 'openid email profile',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        access_type: 'online',
        prompt: 'select_account'
      });

      await this.removeUrlListener();

      this.urlListener = await App.addListener('appUrlOpen', async (event: URLOpenListenerEvent) => {
        await this.removeUrlListener();
        try { await Browser.close(); } catch {}

        const url = event.url;
        const codeMatch = url.match(/[?&]code=([^&#]+)/);
        const errorMatch = url.match(/[?&]error=([^&#]+)/);

        if (errorMatch) {
          this.ngZone.run(() => {
            this.errorMessage = 'Sign-in cancelled.';
            this.cdr.detectChanges();
          });
          return;
        }
        if (codeMatch) {
          await this.exchangeCode(decodeURIComponent(codeMatch[1]));
        }
      });

      await Browser.open({
        url: 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString()
      });
    } catch {
      this.errorMessage = 'Could not open sign-in. Please try again.';
      this.cdr.detectChanges();
    }
  }

  private async exchangeCode(code: string): Promise<void> {
    try {
      const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: this.WEB_CLIENT_ID,
          client_secret: this.WEB_CLIENT_SECRET,
          redirect_uri: this.REDIRECT_URI,
          code_verifier: this.codeVerifier,
          grant_type: 'authorization_code'
        }).toString()
      });
      const tokens = await resp.json();
      if (tokens.id_token) {
        if (!this.storeGoogleSession(tokens.id_token)) {
          this.ngZone.run(() => {
            this.errorMessage = 'Access denied.';
            this.cdr.detectChanges();
          });
          return;
        }
        this.ngZone.run(() => {
          this.router.navigate(['/dashboard']);
          this.cdr.detectChanges();
        });
      } else {
        this.ngZone.run(() => {
          this.errorMessage = tokens.error_description || 'Sign-in failed. Please try again.';
          this.cdr.detectChanges();
        });
      }
    } catch {
      this.ngZone.run(() => {
        this.errorMessage = 'Sign-in failed. Please try again.';
        this.cdr.detectChanges();
      });
    }
  }

  private loginWithGoogleWeb(): void {
    const google = (window as any).google;
    if (!google?.accounts?.id) {
      this.errorMessage = 'Google Sign-In not loaded. Please refresh.';
      this.cdr.detectChanges();
      return;
    }
    const btn = document.querySelector('#hidden-google-btn div[role="button"]') as HTMLElement;
    if (btn) {
      btn.click();
    } else {
      this.errorMessage = 'Google Sign-In not ready. Please refresh.';
      this.cdr.detectChanges();
    }
  }

  private storeGoogleSession(idToken: string): boolean {
    try {
      const payload = JSON.parse(atob(idToken.split('.')[1]));
      localStorage.setItem('token', idToken);
      localStorage.setItem('id_token', idToken);
      localStorage.setItem('user_email', payload.email ?? '');
      localStorage.setItem('user_name', payload.name ?? '');
      return true;
    } catch {
      return false;
    }
  }

  private async removeUrlListener(): Promise<void> {
    if (this.urlListener) {
      await this.urlListener.remove();
      this.urlListener = null;
    }
  }
}

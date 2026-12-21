# Employee Portal

An employee management web app built with **Angular 21** and **Bootstrap 5**.

> **Live demo:** https://tamilmani2003.github.io/Employee-Profile-Application/
>
> Click **Enter Demo** on the login screen. The demo runs fully in the browser with sample data — any changes you make are saved only in your own browser.

![Dashboard](docs/dashboard.png)

| Login | Employees | Reports | Mobile |
|---|---|---|---|
| ![Login](docs/login.png) | ![Employees](docs/employees.png) | ![Reports](docs/reports.png) | ![Mobile](docs/mobile.png) |

## Features

- **Dashboard** — headcount, active / on-leave counts, department breakdown and charts (Chart.js)
- **Employees** — add, edit, delete, search and filter; photo upload
- **Employee details** — individual profile pages
- **Attendance** tracking
- **Reports** — export to PDF (jsPDF) and Excel (SheetJS)
- **Profile, Settings, Contact** pages
- Responsive layout for desktop and mobile; Android build via Capacitor

## Tech stack

Angular 21 (standalone components) · TypeScript · RxJS · Bootstrap 5 · Chart.js · jsPDF · Capacitor

## Run locally

```bash
npm install
npm start
```

Open http://localhost:4200.

## Demo mode

`environment.demoMode` swaps the real REST API for an in-browser mock backend
([src/app/interceptors/mock-backend.interceptor.ts](src/app/interceptors/mock-backend.interceptor.ts)),
so the app runs without a server. Data is stored in `localStorage`.

## Deployment

Every push to `main` builds the app and publishes it to GitHub Pages via
[.github/workflows/deploy.yml](.github/workflows/deploy.yml).

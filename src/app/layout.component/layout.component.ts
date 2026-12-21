import { Component, OnInit } from '@angular/core';

import { AuthService } from '../auth.service/auth.service';

import {
RouterOutlet,
RouterLink,
RouterLinkActive,
Router
} from '@angular/router';

import { ToastComponent } from '../shared/toast/toast.component';

@Component({

selector:'app-layout',

standalone:true,

imports:[
RouterOutlet,
RouterLink,
RouterLinkActive,
ToastComponent
],

templateUrl:'./layout.component.html',

styleUrls:['./layout.component.css']

})

export class LayoutComponent implements OnInit {

darkMode=false;
sidebarOpen=false;

profileImage='https://ui-avatars.com/api/?name=Tamilmani+Murugan&background=2563eb&color=fff&size=200&bold=true';

constructor(

private auth:AuthService,
private router:Router

){}

ngOnInit(){

/* Theme load */

const savedTheme =
localStorage.getItem('theme');

if(savedTheme==='dark'){

this.darkMode=true;

document.body.classList.add(
'dark-theme'
);
document.body.classList.remove(
'dark-mode'
);

}

/* Profile image load */

this.profileImage=
localStorage.getItem(
'profileImage'
) ||
'https://ui-avatars.com/api/?name=Tamilmani+Murugan&background=2563eb&color=fff&size=200&bold=true';

}

logout(){

this.auth.logout();

this.router.navigate([
'/login'
]);

}

toggleSidebar(){
this.sidebarOpen=!this.sidebarOpen;
}

closeSidebar(){
this.sidebarOpen=false;
}

toggleTheme(){

this.darkMode=!this.darkMode;

if(this.darkMode){

document.body.classList.add(
'dark-theme'
);
document.body.classList.remove(
'dark-mode'
);

localStorage.setItem(
'theme',
'dark'
);

}

else{

document.body.classList.remove(
'dark-theme',
'dark-mode'
);

localStorage.setItem(
'theme',
'light'
);

}

}

}

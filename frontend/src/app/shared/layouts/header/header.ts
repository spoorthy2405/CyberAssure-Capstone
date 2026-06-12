import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { UiService } from '../../../core/services/ui.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './header.html'
})
export class Header implements OnInit {

  currentUser: any = {
    name: 'Admin User',
    role: 'Administrator',
    initials: 'AU'
  };

  showDropdown = false;

  private confirmService = inject(ConfirmService);

  private authService = inject(AuthService);
  public uiService = inject(UiService);

  ngOnInit() {
    // Attempt to pull user info from localStorage if present
    const email = localStorage.getItem('email');
    if (email) {
      // Typically the name would be added to the token or login response, 
      // but if not, we show the email username.
      const namePart = email.split('@')[0];
      const formattedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

      this.currentUser = {
        name: email === 'admin@cyberassure.com' ? 'System Administrator' : formattedName,
        role: localStorage.getItem('role') === 'ROLE_ADMIN' ? 'Admin' : 'User',
        initials: email.substring(0, 2).toUpperCase()
      };
    }
  }

  toggleDropdown() {
    this.showDropdown = !this.showDropdown;
  }

  logout() {
    this.confirmService.confirm({
      title: 'Log Out',
      message: 'Are you sure you want to log out?',
      type: 'warning'
    }).subscribe(res => {
      if (res) {
        this.authService.logout();
      }
    });
  }

}
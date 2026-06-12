import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CommonModule } from '@angular/common';
import { UiService } from '../../../core/services/ui.service';


@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './sidebar.html'
})
export class Sidebar implements OnInit {

  private confirmService = inject(ConfirmService);

  private authService = inject(AuthService);
  public uiService = inject(UiService);

  userRole = signal<string>('');
  basePath = signal<string>('');

  ngOnInit() {
    const role = localStorage.getItem('role');
    if (role) {
      this.userRole.set(role);
      
      if (role === 'ROLE_ADMIN') this.basePath.set('/admin');
      else if (role === 'ROLE_UNDERWRITER') this.basePath.set('/underwriter');
      else if (role === 'ROLE_CLAIMS_OFFICER') this.basePath.set('/claims');
      else this.basePath.set('/customer');
    }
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
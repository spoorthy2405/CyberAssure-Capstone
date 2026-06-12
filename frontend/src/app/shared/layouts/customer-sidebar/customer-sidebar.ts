import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { UiService } from '../../../core/services/ui.service';
import { CommonModule } from '@angular/common';


@Component({
    selector: 'app-customer-sidebar',
    standalone: true,
    imports: [RouterLink, RouterLinkActive, CommonModule],
    templateUrl: './customer-sidebar.html'
})
export class CustomerSidebar {
    private confirmService = inject(ConfirmService);
    private authService = inject(AuthService);
    public uiService = inject(UiService);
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

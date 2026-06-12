import { Component, OnInit, inject } from '@angular/core';
import { AdminApiService } from '../../../core/services/admin-api-service';


@Component({
  selector: 'admin-users',
  standalone: true,
  imports: [],
  templateUrl: './users.html'
})
export class Users implements OnInit {

  users: any[] = [];

  private api = inject(AdminApiService);

  ngOnInit() {
    this.api.getCustomers().subscribe(res => {
      this.users = res;
    })
  }

}
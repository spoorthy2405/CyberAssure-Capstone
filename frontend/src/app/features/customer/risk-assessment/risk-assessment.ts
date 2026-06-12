import { Component, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { CustomerService } from '../services/customer.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
    standalone: true,
    imports: [FormsModule],
    templateUrl: './risk-assessment.html'
})
export class RiskAssessment {

    private notificationService = inject(NotificationService);
    data: any = {};

    private service = inject(CustomerService);

    submit() {
        this.service.createRisk(this.data).subscribe(() => {
            this.notificationService.showSuccess("Risk Assessment Submitted");
        });
    }

}
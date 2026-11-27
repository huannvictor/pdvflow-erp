import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NgpButton } from 'ng-primitives/button';
import { SaleService } from '../../core/services/sale';
import { DashboardReports } from '../../core/models/erp.models';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, NgpButton],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly saleService = inject(SaleService);

  reports = signal<DashboardReports | null>(null);
  loading = signal(true);
  errorMessage = signal<string | null>(null);

  totalRevenue = computed(() => {
    const summary = this.reports()?.paymentSummary ?? [];
    return summary.reduce((acc, item) => acc + item.revenue, 0);
  });

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.saleService.getDashboardReports().subscribe({
      next: (data) => {
        this.reports.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Erro ao carregar relatórios');
        this.loading.set(false);
      },
    });
  }
}

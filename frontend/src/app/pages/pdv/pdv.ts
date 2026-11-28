import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { PaymentMethod, Product, Sale } from '../../core/models/erp.models';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { NgpButton } from 'ng-primitives/button';
import { NgpInput } from 'ng-primitives/input';
import { ProductService } from '../../core/services/product';
import { SaleService } from '../../core/services/sale';

interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-pdv',
  imports: [FormsModule, CurrencyPipe, DatePipe, NgpButton, NgpInput],
  templateUrl: './pdv.html',
  styleUrl: './pdv.css',
})
export class Pdv implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly saleService = inject(SaleService);

  products = signal<Product[]>([]);
  cart = signal<CartItem[]>([]);
  searchTerm = signal('');
  customerCpf = signal('');
  paymentMethod = signal<PaymentMethod>('PIX');
  amountPaid = signal<number>(0);

  submitting = signal(false);
  errorMessage = signal<string | null>(null);
  lastSale = signal<Sale | null>(null); // quando preenchido, abre o modal do cupom fiscal

  // Produtos filtrados pela busca (nome, cod de barras)
  filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();
    if (!term) {
      return this.products();
    }

    return this.products().filter(
      (p) => p.name.toLowerCase().includes(term) || p.ean.includes(term),
    );
  });

  // Total de vendas recalculando automaticamente
  totalAmount = computed(() =>
    this.cart().reduce((acc, item) => acc + Number(item.product.salePrice) * item.quantity, 0),
  );

  // Troco recalculado em tempo real
  changeAmount = computed(() => {
    const diff = this.amountPaid() - this.totalAmount();
    return diff > 0 ? diff : 0;
  });

  ngOnInit(): void {
    this.loadProducts();
  }
  loadProducts(): void {
    this.productService.getAll().subscribe({
      next: (data) => this.products.set(data),
      error: () => this.errorMessage.set('Erro ao carregar produtos do caixa.'),
    });
  }

  //Atalho F2 do teclado
  @HostListener('window:keydown.F2', ['$event'])
  handleF2(event: Event): void {
    event.preventDefault();
    if (this.cart().length > 0 && !this.lastSale() && !this.submitting()) {
      this.finalizeSale();
    }
  }

  // busca rápida por EAN ao apertar enter no campo de busca
  onSearchEnter(): void {
    const term = this.searchTerm().trim();
    if (!term) return;

    const exact = this.products().find((p) => p.ean === term);
    if (exact) {
      this.addToCart(exact);
      this.searchTerm.set('');
    }
  }

  addToCart(product: Product): void {
    this.errorMessage.set(null);

    if (product.stockQty <= 0) {
      this.errorMessage.set(`Produto ${product.name} sem estoque disponível.`);
      return;
    }

    this.cart.update((items) => {
      const existing = items.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQty) {
          this.errorMessage.set(`Estoque máximo atingido para ${product.name}`);
          return items;
        }
        return items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...items, { product, quantity: 1 }];
    });
  }

  updateQuantity(productId: string, delta: number): void {
    this.cart.update((items) =>
      items
        .map((item) => {
          if (item.product.id !== productId) return item;

          const nextQty = item.quantity + delta;
          if (nextQty > item.product.stockQty) {
            this.errorMessage.set(`Estoque máximo: ${item.product.stockQty} un.`);
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0),
    );
  }

  finalizeSale(): void {
    if (this.cart().length === 0) return;

    const total = Number(this.totalAmount().toFixed(2));
    const paid = this.paymentMethod() === 'CASH' ? this.amountPaid() : total;

    if (paid < total) {
      this.errorMessage.set(`Valor recebido é menor que o total de venda.`);
      return;
    }

    // Sanitiza CPF
    const cleanCpf = this.customerCpf().replace(/\D/g, '');
    if (cleanCpf && cleanCpf.length !== 11) {
      this.errorMessage.set(`CPF inválido. Informe os 11 dígitos ou deixe em branco.`);
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.saleService
      .create({
        customerCpf: cleanCpf || undefined,
        paymentMethod: this.paymentMethod(),
        amountPaid: paid,
        items: this.cart().map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      })
      .subscribe({
        next: (sale) => {
          this.lastSale.set(sale);
          this.cart.set([]);
          this.customerCpf.set('');
          this.amountPaid.set(0);
          this.submitting.set(false);
          this.loadProducts(); // atualiza o estoque na tela
        },
        error: (err) => {
          const msg = err?.error?.message;
          this.errorMessage.set(
            Array.isArray(msg) ? msg.join(' | ') : (msg ?? 'Erro ao finalizar venda.'),
          );
          this.submitting.set(false);
        },
      });
  }

  downloadXml(sale: Sale): void {
    this.saleService.getXml(sale.id).subscribe({
      next: (xmlContent) => {
        const blob = new Blob([xmlContent], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `nfce-${sale.receiptNumber}.xml`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.errorMessage.set(`Erro ao baixar XML da NFC-e.`),
    });
  }

  closeReceiptModal(): void {
    this.lastSale.set(null);
  }
}

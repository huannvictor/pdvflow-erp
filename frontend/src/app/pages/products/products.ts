import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { NgpButton } from 'ng-primitives/button'
import { NgpInput } from 'ng-primitives/input';
import { NgpFormField, NgpLabel } from 'ng-primitives/form-field';
import { ProductService } from '../../core/services/product';
import { Product } from '../../core/models/erp.models';

@Component({
  selector: 'app-products',
  imports: [ReactiveFormsModule, CurrencyPipe, NgpButton, NgpInput, NgpFormField, NgpLabel],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class Products implements OnInit {
  private readonly productService = inject(ProductService)
  private readonly fb = inject(FormBuilder)

  products = signal<Product[]>([])
  loading = signal(true)
  submitting = signal(false)
  errorMessage = signal<string | null>(null)

  form = this.fb.nonNullable.group({
    ean: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(13)]],
    name: ['', [Validators.required]],
    costPrice: [0, [Validators.required, Validators.min(0)]],
    salePrice: [0, [Validators.required, Validators.min(0.01)]],
    stockQty: [10, [Validators.required, Validators.min(0)]],
    minStockQty: [5, [Validators.required, Validators.min(0)]],
    ncm: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(8)]],
    cfop: ['5102', [Validators.required, Validators.minLength(4), Validators.maxLength(4)]],
    csosn: ['102', [Validators.required, Validators.minLength(3), Validators.maxLength(3)]],
    icmsRate: [18, [Validators.required, Validators.min(0), Validators.max(100)]],
  })

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true)
    this.productService.getAll().subscribe({
      next: (data) => {
        this.products.set(data)
        this.loading.set(false)
      },
      error: () => {
        this.errorMessage.set('Erro ao carregar produtos. Verifique se o backend está rodando.')
        this.loading.set(false)
      }
    })
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      this.errorMessage.set('Confira os campos: EAN, NCM e Preço')
      return
    }

    this.submitting.set(true)
    this.errorMessage.set(null)

    this.productService.create(this.form.getRawValue()).subscribe({
      next: (created) => {
        this.products.update((list) => [...list, created])
        this.form.reset({
          ean: '',
          name: '',
          costPrice: 0,
          salePrice: 0,
          stockQty: 10,
          minStockQty: 5,
          ncm: '',
          cfop: '5102',
          csosn: '102',
          icmsRate: 18
        })
        this.submitting.set(false)
      },
      error: (err) => {
        const msg = err?.error?.message
        this.errorMessage.set(Array.isArray(msg) ? msg.join(' | ') : (msg ?? 'Erro ao cadastrar produto'))
        this.submitting.set(false)
      }
    })
  }

  deleteProduct(id: string): void {
    this.productService.delete(id).subscribe({
      next: () => {
        this.products.update((list) => list.filter(p => p.id !== id))
      },
      error: () => {
        this.errorMessage.set('Não foi possível excluir produto (produto já vinculado a uma venda fiscal)')
      }
    })
  }
}

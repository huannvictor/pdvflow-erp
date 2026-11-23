import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { CreateProductDto, Product } from "../models/erp.models";

@Injectable({
    providedIn: 'root'
})
export class ProductService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = 'http://localhost:3000/products';

    getAll(): Observable<Product[]> {
        return this.http.get<Product[]>(this.apiUrl)
    }

    getByEan(ean: string): Observable<Product> {
        return this.http.get<Product>(`${this.apiUrl}/ean/${ean}`)
    }

    create(payload: CreateProductDto): Observable<Product> {
        return this.http.post<Product>(this.apiUrl, payload)
    }

    update(id: string, payload: Partial<CreateProductDto>): Observable<Product> {
        return this.http.patch<Product>(`${this.apiUrl}/${id}`, payload)
    }

    delete(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`)
    }
}

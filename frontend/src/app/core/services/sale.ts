import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { CreateSaleDto, DashboardReports, Sale } from "../models/erp.models";

@Injectable({
    providedIn: 'root'
})
export class SaleService {
    private readonly http = inject(HttpClient)
    private readonly apiUrl = 'http://localhost:3000/sales'

    create(payload: CreateSaleDto): Observable<Sale> {
        return this.http.post<Sale>(this.apiUrl, payload)
    }

    getAll(): Observable<Sale[]> {
        return this.http.get<Sale[]>(this.apiUrl)
    }

    getXml(id: string): Observable<string> {
        return this.http.get(`${this.apiUrl}/${id}/xml`, { responseType: 'text' })
    }

    getDashboardReports(): Observable<DashboardReports> {
        return this.http.get<DashboardReports>(`${this.apiUrl}/reports/dashboard`)
    }
}
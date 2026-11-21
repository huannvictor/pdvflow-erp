import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Min, ValidateNested } from "class-validator";

export class CreateSaleItemDto {
    @IsUUID()
    productId: string;

    @IsInt()
    @Min(1)
    quantity: number;
}

export class CreateSaleDto {
    @IsOptional()
    @IsString()
    @Matches(/^\d{11}$/)
    customerCpf?: string;

    @IsIn(['PIX', 'CREDIT', 'DEBIT', 'CASH'])
    paymentMethod: string;

    @IsNumber()
    @Min(0)
    amountPaid: number;

    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => CreateSaleItemDto)
    items: CreateSaleItemDto[];
}

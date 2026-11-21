import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Length, Max, Min } from "class-validator";

export class CreateProductDto {
    @IsString()
    @Length(8, 13)
    ean: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsNumber()
    @Min(0)
    costPrice: number;

    @IsNumber()
    @Min(0)
    salePrice: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    stockQty?: number

    @IsOptional()
    @IsInt()
    @Min(0)
    minStockQty?: number

    @IsString()
    @Length(8, 8)
    ncm: string;

    @IsString()
    @Length(4, 4)
    cfop: string;

    @IsString()
    @Length(3, 3)
    csosn: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(100)
    icmsRate?: number;
}

import { apiRequest } from "@/lib/apiClient";
import type {
  AddProductImageRequest,
  Category,
  MediaUploadResponse,
  ProductDetail,
  ProductImage,
  ProductSummary,
  ProductVariant,
  StockMovement,
  UpdateProductImageRequest,
  UpsertCategoryRequest,
  UpsertProductRequest,
  UpsertVariantRequest,
} from "@/types/api";
import type { PageResponse } from "@/types/pagination";

export function listAdminCategories(): Promise<Category[]> {
  return apiRequest<Category[]>("/api/v1/admin/categories");
}

export function createCategory(request: UpsertCategoryRequest): Promise<Category> {
  return apiRequest<Category>("/api/v1/admin/categories", {
    method: "POST",
    body: request,
  });
}

export function updateCategory(categoryId: number, request: UpsertCategoryRequest): Promise<Category> {
  return apiRequest<Category>(`/api/v1/admin/categories/${categoryId}`, {
    method: "PATCH",
    body: request,
  });
}

export function listAdminProducts(page: number, size: number): Promise<PageResponse<ProductSummary>> {
  return apiRequest<PageResponse<ProductSummary>>("/api/v1/admin/products", {
    query: { page, size },
  });
}

export function createProduct(request: UpsertProductRequest): Promise<ProductDetail> {
  return apiRequest<ProductDetail>("/api/v1/admin/products", {
    method: "POST",
    body: request,
  });
}

export function updateProduct(productId: number, request: UpsertProductRequest): Promise<ProductDetail> {
  return apiRequest<ProductDetail>(`/api/v1/admin/products/${productId}`, {
    method: "PATCH",
    body: request,
  });
}

export function softDeleteProduct(productId: number): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/products/${productId}`, {
    method: "DELETE",
  });
}

export function getProductBySlug(slug: string): Promise<ProductDetail> {
  return apiRequest<ProductDetail>(`/api/v1/products/${encodeURIComponent(slug)}`);
}

export function createVariant(productId: number, request: UpsertVariantRequest): Promise<ProductVariant> {
  return apiRequest<ProductVariant>(`/api/v1/admin/products/${productId}/variants`, {
    method: "POST",
    body: request,
  });
}

export function updateVariant(variantId: number, request: UpsertVariantRequest): Promise<ProductVariant> {
  return apiRequest<ProductVariant>(`/api/v1/admin/variants/${variantId}`, {
    method: "PATCH",
    body: request,
  });
}

export function addProductImage(productId: number, request: AddProductImageRequest): Promise<ProductImage> {
  return apiRequest<ProductImage>(`/api/v1/admin/products/${productId}/images`, {
    method: "POST",
    body: request,
  });
}

export function updateProductImage(
  productId: number,
  imageId: number,
  request: UpdateProductImageRequest,
): Promise<ProductImage> {
  return apiRequest<ProductImage>(`/api/v1/admin/products/${productId}/images/${imageId}`, {
    method: "PATCH",
    body: request,
  });
}

export function deleteProductImage(productId: number, imageId: number): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/products/${productId}/images/${imageId}`, {
    method: "DELETE",
  });
}

export function uploadMediaImage(file: File): Promise<MediaUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<MediaUploadResponse>("/api/v1/admin/media/upload", {
    method: "POST",
    body: formData,
  });
}

export function listVariantStockMovements(variantId: number): Promise<StockMovement[]> {
  return apiRequest<StockMovement[]>(`/api/v1/admin/variants/${variantId}/stock-movements`);
}

export interface ProductCopySuggestion {
  description: string;
  stylingNote: string;
  altText: string;
  detectedMaterial: string;
}

export interface GenerateProductCopyInput {
  image: File;
  productName?: string;
  editionCode?: string;
}

export function generateProductCopyFromImage({
  image,
  productName,
  editionCode,
}: GenerateProductCopyInput): Promise<ProductCopySuggestion> {
  const formData = new FormData();
  formData.append("image", image);
  if (productName?.trim()) {
    formData.append("productName", productName.trim());
  }
  if (editionCode?.trim()) {
    formData.append("editionCode", editionCode.trim());
  }
  return apiRequest<ProductCopySuggestion>("/api/v1/admin/catalog/ai-copy", {
    method: "POST",
    body: formData,
  });
}

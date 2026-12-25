"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AddProductImageRequest,
  UpdateProductImageRequest,
  UpsertCategoryRequest,
  UpsertProductRequest,
  UpsertVariantRequest,
} from "@/types/api";
import {
  addProductImage,
  createCategory,
  createProduct,
  createVariant,
  deleteProductImage,
  getProductBySlug,
  listAdminCategories,
  listAdminProducts,
  listVariantStockMovements,
  softDeleteProduct,
  updateCategory,
  updateProduct,
  updateProductImage,
  updateVariant,
  uploadMediaImage,
} from "./catalogApi";

export function useAdminCategoriesQuery(enabled = true) {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: listAdminCategories,
    enabled,
  });
}

export function useAdminProductsQuery(page: number, size: number, enabled = true) {
  return useQuery({
    queryKey: ["admin", "products", page, size],
    queryFn: () => listAdminProducts(page, size),
    enabled,
  });
}

export function useProductBySlugQuery(slug: string | null) {
  return useQuery({
    queryKey: ["catalog", "product", slug],
    queryFn: () => getProductBySlug(slug ?? ""),
    enabled: Boolean(slug),
  });
}

function invalidateCatalog(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
  void queryClient.invalidateQueries({ queryKey: ["catalog", "product"] });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UpsertCategoryRequest) => createCategory(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ categoryId, request }: { categoryId: number; request: UpsertCategoryRequest }) =>
      updateCategory(categoryId, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UpsertProductRequest) => createProduct(request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, request }: { productId: number; request: UpsertProductRequest }) =>
      updateProduct(productId, request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => softDeleteProduct(productId),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useCreateVariantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, request }: { productId: number; request: UpsertVariantRequest }) =>
      createVariant(productId, request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useUpdateVariantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ variantId, request }: { variantId: number; request: UpsertVariantRequest }) =>
      updateVariant(variantId, request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["admin", "variants"] });
    },
  });
}

export function useAddProductImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, request }: { productId: number; request: AddProductImageRequest }) =>
      addProductImage(productId, request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useUpdateProductImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      imageId,
      request,
    }: {
      productId: number;
      imageId: number;
      request: UpdateProductImageRequest;
    }) => updateProductImage(productId, imageId, request),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useDeleteProductImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, imageId }: { productId: number; imageId: number }) =>
      deleteProductImage(productId, imageId),
    onSuccess: () => {
      invalidateCatalog(queryClient);
    },
  });
}

export function useUploadMediaImageMutation() {
  return useMutation({
    mutationFn: (file: File) => uploadMediaImage(file),
  });
}

export function useVariantStockMovementsQuery(variantId: number, enabled = true) {
  return useQuery({
    queryKey: ["admin", "variants", variantId, "stock-movements"],
    queryFn: () => listVariantStockMovements(variantId),
    enabled,
  });
}

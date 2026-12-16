"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AddProductImageRequest,
  UpsertCategoryRequest,
  UpsertProductRequest,
  UpsertVariantRequest,
} from "@/types/api";
import {
  addProductImage,
  createCategory,
  createProduct,
  createVariant,
  getProductBySlug,
  listAdminCategories,
  listAdminProducts,
  softDeleteProduct,
  updateCategory,
  updateProduct,
  updateVariant,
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

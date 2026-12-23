import { z } from 'zod';
import {
  AUDIT_CATEGORIES,
  MARKETPLACE_TYPES,
  RECOMMENDATION_ACTIONS,
  RISK_SEVERITIES,
} from './enums.js';

export const ProductVariantInputSchema = z.object({
  sku: z.string().trim().max(120).optional(),
  barcode: z.string().trim().max(120).optional(),
  color: z.string().trim().max(80).optional(),
  size: z.string().trim().max(80).optional(),
  price: z.number().nonnegative().optional(),
  stock: z.number().int().nonnegative().optional(),
  dimensions: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  attributes: z.record(z.string(), z.string()).optional(),
});

export const ProductImageInputSchema = z.object({
  url: z.string().url(),
  position: z.number().int().nonnegative().default(0),
  altText: z.string().max(300).optional(),
});

export const ProductInputSchema = z.object({
  externalId: z.string().trim().max(120).optional(),
  marketplace: z.enum(MARKETPLACE_TYPES).default('TRENDYOL'),
  title: z.string().trim().min(3, 'Ürün adı en az 3 karakter olmalıdır').max(300),
  description: z.string().trim().max(20000).default(''),
  brand: z.string().trim().max(120).optional(),
  category: z.string().trim().max(200).optional(),
  attributes: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  dimensions: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  technicalDetails: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  sellerNotes: z.string().trim().max(5000).optional(),
  variants: z.array(ProductVariantInputSchema).default([]),
  images: z.array(ProductImageInputSchema).default([]),
});

export type ProductInput = z.infer<typeof ProductInputSchema>;

export const AuditFindingOutputSchema = z.object({
  name: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(2000),
  field: z.string().trim().min(1).max(120),
  category: z.enum(AUDIT_CATEGORIES),
  severity: z.enum(RISK_SEVERITIES),
  confidence: z.number().min(0).max(1).default(0.9),
  requiresVerification: z.boolean().default(false),
  rationale: z.string().trim().min(5).max(2000),
  suggestion: z.string().trim().min(5).max(2000),
  recommendedText: z.string().trim().max(5000).optional(),
  recommendedAction: z.enum(RECOMMENDATION_ACTIONS).default('REVIEW_FINDING'),
});

export type AuditFindingOutput = z.infer<typeof AuditFindingOutputSchema>;

export const ExtensionIngestSchema = z.object({
  pageUrl: z.string().url(),
  marketplace: z.enum(MARKETPLACE_TYPES).default('TRENDYOL'),
  extractedAt: z.string().datetime().optional(),
  extractionWarnings: z.array(z.string()).default([]),
  product: ProductInputSchema,
});

export type ExtensionIngestInput = z.infer<typeof ExtensionIngestSchema>;

export const ReturnRecordRowSchema = z.object({
  orderNumber: z.string().trim().max(120).optional(),
  sku: z.string().trim().max(120).optional(),
  productTitle: z.string().trim().min(1).max(300),
  category: z.string().trim().max(200).optional(),
  returnReason: z.string().trim().min(2).max(1000),
  customerComment: z.string().trim().max(3000).optional(),
  returnDate: z.string().optional(),
  quantity: z.number().int().positive().default(1),
});

export type ReturnRecordRow = z.infer<typeof ReturnRecordRowSchema>;

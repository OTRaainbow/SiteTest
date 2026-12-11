import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  getStorefrontPayload,
  removeProduct,
  upsertProduct,
} from '@/lib/storefrontService';
import { recordAuditLog } from '@/lib/enterpriseService';
import { sanitizeText, validateProductPayload } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'products');
  if (!auth.ok) return auth.response;

  const payload = await getStorefrontPayload({ includeInactive: true });
  return NextResponse.json({ products: payload.products }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'products');
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => null);
    const validated = validateProductPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const result = await upsertProduct(validated.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در ذخیره محصول.' },
        { status: 500 }
      );
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: validated.data.id ? 'UPDATE_PRODUCT' : 'CREATE_PRODUCT',
      resourceType: 'products',
      resourceId: String(result.product?.id ?? validated.data.id ?? ''),
      summary: `${validated.data.id ? 'ویرایش' : 'ثبت'} محصول: ${validated.data.title}`,
      ipAddress: auth.ip,
    });

    try {
      revalidatePath('/');
      revalidatePath('/sitemap.xml');
    } catch {
      // ignore
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در ثبت یا ویرایش محصول.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminSession(request, ['products', 'seo']);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      action?: string;
      id?: number;
      ids?: number[];
      patch?: {
        isActive?: boolean;
        inStock?: boolean;
        isFeatured?: boolean;
        isBestseller?: boolean;
        priceDeltaPercent?: number;
        stockQty?: number;
        category?: string;
        categorySlug?: string;
      };
      items?: unknown[];
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'بدنه درخواست نامعتبر است.' }, { status: 400 });
    }

    const current = await getStorefrontPayload({ includeInactive: true });

    if (body.action === 'duplicate' && body.id) {
      const source = current.products.find((p) => p.id === Number(body.id));
      if (!source) {
        return NextResponse.json({ error: 'محصول مبدا یافت نشد.' }, { status: 404 });
      }
      const { id: _omit, ...rest } = source;
      void _omit;
      const cloned = validateProductPayload({
        ...rest,
        title: `${source.title} (کپی)`,
        sku: `${source.sku}-COPY-${Date.now().toString().slice(-3)}`,
        slug: `${source.slug || `product-${source.id}`}-copy-${Date.now().toString().slice(-3)}`,
      });
      if (!cloned.ok) {
        return NextResponse.json({ error: cloned.error }, { status: 400 });
      }
      const saved = await upsertProduct(cloned.data);
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'DUPLICATE_PRODUCT',
        resourceType: 'products',
        resourceId: String(saved.product?.id ?? ''),
        summary: `کپی از محصول ${source.title}`,
        ipAddress: auth.ip,
      });
      return NextResponse.json(saved, { status: 201 });
    }

    if (body.action === 'bulk-update' && Array.isArray(body.ids) && body.patch) {
      const idSet = new Set(body.ids.map((x) => Number(x)).filter(Boolean));
      const updatedProducts = [];

      for (const prod of current.products) {
        if (!idSet.has(prod.id)) continue;
        const p = { ...prod };
        if (typeof body.patch.isActive === 'boolean') p.isActive = body.patch.isActive;
        if (typeof body.patch.isFeatured === 'boolean') p.isFeatured = body.patch.isFeatured;
        if (typeof body.patch.isBestseller === 'boolean') p.isBestseller = body.patch.isBestseller;
        if (typeof body.patch.inStock === 'boolean') {
          p.inStock = body.patch.inStock;
          if (!p.inStock) p.stockQty = 0;
          else if ((p.stockQty ?? 0) === 0) p.stockQty = 15;
        }
        if (typeof body.patch.stockQty === 'number' && Number.isFinite(body.patch.stockQty)) {
          p.stockQty = Math.max(0, Math.round(body.patch.stockQty));
          p.inStock = p.stockQty > 0;
        }
        if (
          typeof body.patch.priceDeltaPercent === 'number' &&
          Number.isFinite(body.patch.priceDeltaPercent) &&
          body.patch.priceDeltaPercent !== 0
        ) {
          p.price = Math.max(
            1000,
            Math.round((p.price * (100 + body.patch.priceDeltaPercent)) / 100 / 1000) * 1000
          );
        }
        if (body.patch.category && body.patch.categorySlug) {
          p.category = sanitizeText(body.patch.category, 100);
          p.categorySlug = sanitizeText(body.patch.categorySlug, 80);
        }

        const val = validateProductPayload(p);
        if (val.ok) {
          const res = await upsertProduct(val.data);
          if (res.product) updatedProducts.push(res.product);
        }
      }

      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'BULK_UPDATE_PRODUCTS',
        resourceType: 'products',
        summary: `ویرایش گروهی ${updatedProducts.length} محصول`,
        ipAddress: auth.ip,
      });

      return NextResponse.json({ ok: true, products: updatedProducts }, { status: 200 });
    }

    if (body.action === 'bulk-import' && Array.isArray(body.items)) {
      const imported = [];
      for (const rawItem of body.items.slice(0, 60)) {
        const val = validateProductPayload(rawItem);
        if (val.ok) {
          const res = await upsertProduct(val.data);
          if (res.product) imported.push(res.product);
        }
      }
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'IMPORT_PRODUCTS',
        resourceType: 'products',
        summary: `درون‌ریزی گروهی ${imported.length} محصول`,
        ipAddress: auth.ip,
      });
      return NextResponse.json({ ok: true, count: imported.length, products: imported }, { status: 200 });
    }

    return NextResponse.json({ error: 'عملیات گروهی نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در عملیات گروهی محصولات.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'products');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const ids = idsParam
        .split(',')
        .map((x) => Math.round(Number(x)))
        .filter((x) => Number.isFinite(x) && x > 0);
      for (const id of ids) {
        await removeProduct(id);
      }
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'BULK_DELETE_PRODUCTS',
        resourceType: 'products',
        summary: `حذف گروهی ${ids.length} محصول`,
        ipAddress: auth.ip,
      });
      return NextResponse.json({ ok: true, deletedCount: ids.length }, { status: 200 });
    }

    const idParam = searchParams.get('id');
    const productId = Math.round(Number(idParam));

    if (!Number.isFinite(productId) || productId <= 0) {
      return NextResponse.json(
        { error: 'شناسه محصول نامعتبر است.' },
        { status: 400 }
      );
    }

    const result = await removeProduct(productId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در حذف محصول.' },
        { status: 500 }
      );
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_PRODUCT',
      resourceType: 'products',
      resourceId: String(productId),
      summary: `حذف محصول با شناسه #${productId}`,
      ipAddress: auth.ip,
    });

    try {
      revalidatePath('/');
    } catch {
      // ignore
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در حذف محصول.' },
      { status: 500 }
    );
  }
}

import type { NextResponse } from 'next/server';
import { requireRole, toAuthErrorResponse } from '@/lib/auth';
import { fail } from '@/lib/api-response';
import { StoreError } from './service';
export async function storeRoute(request:Request, action:(userId:number)=>Promise<NextResponse>) {
  try { const claims=await requireRole(request,'INFLUENCER');return await action(claims.userId); }
  catch(error) {
    const auth=toAuthErrorResponse(error);if(auth)return auth;
    if(error instanceof StoreError)return fail(error.code,error.message,error.status);
    console.error('[store] request failed',error instanceof Error ? error.name : 'UnknownError');
    return fail('store_error','We couldn’t complete your store request. Please try again.',500);
  }
}

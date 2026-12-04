import type { NextResponse } from 'next/server';
import { requireRole, toAuthErrorResponse } from '@/lib/auth';
import { fail } from '@/lib/api-response';
import { BillingError, requirePlanAccess } from '@/domains/billing/service';
import { StoreError } from './service';
/** `requirePlan` locks a change once the trial has ended without a plan (402 plan_required). */
export async function storeRoute(request:Request, action:(userId:number,requirePlan:()=>Promise<void>)=>Promise<NextResponse>) {
  try { const claims=await requireRole(request,'INFLUENCER');return await action(claims.userId,()=>requirePlanAccess(claims.userId,claims.email)); }
  catch(error) {
    const auth=toAuthErrorResponse(error);if(auth)return auth;
    if(error instanceof StoreError||error instanceof BillingError)return fail(error.code,error.message,error.status);
    console.error('[store] request failed',error instanceof Error ? error.name : 'UnknownError');
    return fail('store_error','We couldn’t complete your store request. Please try again.',500);
  }
}

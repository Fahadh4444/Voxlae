import api from './api';
import type { CreatorStore,StoreDocument,StoreAnalytics } from '@/domains/store/types';
export const getStore=()=>api.get<CreatorStore|null>('/store');
export const checkStoreName=(name:string)=>api.get<{slug:string;available:boolean;reason:string}>(`/store/availability?name=${encodeURIComponent(name)}`);
export const createStore=(slug:string,displayName:string)=>api.post<CreatorStore>('/store',{slug,displayName});
export const saveStore=(version:number,document:StoreDocument)=>api.put<CreatorStore>('/store',{version,document});
export const publishStore=(version:number,publish:boolean)=>api.post<CreatorStore>('/store/publish',{version,publish});
export const getStoreAnalytics=(days:number)=>api.get<StoreAnalytics>(`/store/analytics?days=${days}`);

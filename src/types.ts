export type Role = 'owner' | 'worker'
export type Pay = 'cash' | 'upi' | 'udhar'
export interface Category { id: string; name: string; types: { id: string; name: string; hidden?: boolean }[]; hidden?: boolean }
export interface PriceCode { code: string; label: string; cost: number; min: number; qty?: number }
export interface Item {
  id: string; name: string; cat: string; type: string; fits: string[]; loc: string
  qty: number; lowAt: number; price: number
  cost?: number; min?: number   // simple items
  codes?: PriceCode[]           // coded items
  outAt?: string
}
export interface SaleLine { itemId: string; name: string; code?: string; qty: number; price: number; cost: number; min: number }
export interface Sale { id: string; ts: string; worker: string; customerId?: string; pay: Pay; lines: SaleLine[] }
export interface Customer { id: string; name: string; phone: string; offersOk: boolean; createdAt: string }
type PreStatus = 'advance' | 'bought' | 'ready' | 'delivered'
export interface Preorder { id: string; customerId: string; item: string; model: string; total: number; advance: number; status: PreStatus; createdAt: string; due: string; by: string }
interface UdharEdit { old: number; new: number; reason: string; by: string; ts: string }
export interface Udhar { id: string; customerId: string; amount: number; original: number; createdAt: string; by: string; note: string; payments: { amt: number; ts: string; by: string }[]; edits: UdharEdit[] }
export interface Reorder { id: string; itemId?: string; text: string; qty: number; by: string; ts: string }
export interface Expense { id: string; ts: string; label: string; amount: number }
export interface Worker { id: string; name: string; username: string; active: boolean; since: string }
export interface Activity { id: string; ts: string; who: string; what: string; kind: 'login' | 'cost' | 'pin' | 'udhar' | 'stock' | 'device' | 'worker'; bad?: boolean }
interface Device { id: string; who: string; name: string; lastSeen: string; current?: boolean }
export interface Template { id: string; name: string; body: string }
interface CustomerList { id: string; name: string; ids: string[] }
export interface Settings { shopName: string; supplierPhone: string; defaultLowAt: number; pinSeconds: 5 | 10 | 30; pin: string }
export interface Data {
  version: number; generatedOn: string
  categories: Category[]; items: Item[]; sales: Sale[]; customers: Customer[]; preorders: Preorder[]
  udhar: Udhar[]; reorders: Reorder[]; expenses: Expense[]; workers: Worker[]; activity: Activity[]
  devices: Device[]; templates: Template[]; lists: CustomerList[]; settings: Settings
}

export type Role = 'owner' | 'worker'
export type Pay = 'cash' | 'upi' | 'udhar'
export interface Category { id: string; name: string; hidden?: boolean }
export interface PriceCode { code: string; label: string; cost: number; min: number; qty?: number }
export interface Item {
  id: string; name: string; cat: string; fits: string[]; loc: string
  qty: number; lowAt: number; price: number
  cost?: number; min?: number   // simple items
  codes?: PriceCode[]           // items sold by quality code
  outAt?: string
}
// A repair job the owner has priced: the worker bills it by code. Not part of stock, no minimum price.
export interface RepairCode { code: string; name: string; cost: number }
// stock = from Stock (qty drops) · repair = by repair code · spot = bought and sold on the spot · preorder = a delivered pre-order
export type LineKind = 'stock' | 'repair' | 'spot' | 'preorder'
// min is 0 when there is no minimum price (repair, on-spot and pre-order lines).
export interface SaleLine { kind: LineKind; itemId?: string; code?: string; name: string; qty: number; price: number; cost: number; min: number }
// advance: part of the total already paid earlier (a pre-order advance); `pay` is how the rest was paid.
export interface Sale { id: string; ts: string; worker: string; customerId?: string; pay: Pay; lines: SaleLine[]; advance?: number }
export interface Customer { id: string; name: string; phone: string; offersOk: boolean; createdAt: string }
// A lowered price (bargain or correction) on an udhar or a pre-order.
export interface PriceEdit { old: number; new: number; reason: string; by: string; ts: string }
type PreStatus = 'advance' | 'bought' | 'delivered'
// cost: purchase price entered at "Mark bought".
export interface Preorder { id: string; customerId: string; item: string; model: string; total: number; advance: number; cost?: number; status: PreStatus; createdAt: string; due: string; by: string; edits: PriceEdit[] }
export interface Udhar { id: string; customerId: string; amount: number; original: number; createdAt: string; by: string; note: string; payments: { amt: number; ts: string; by: string }[]; edits: PriceEdit[] }
export interface Reorder { id: string; itemId?: string; text: string; qty: number; by: string; ts: string }
export interface Expense { id: string; ts: string; label: string; amount: number; by: string }
export interface Worker { id: string; name: string; username: string; active: boolean; since: string }
export interface Activity { id: string; ts: string; who: string; what: string; kind: 'login' | 'cost' | 'pin' | 'edit' | 'stock' | 'device' | 'worker'; bad?: boolean }
interface Device { id: string; who: string; name: string; lastSeen: string; current?: boolean }
export interface Template { id: string; name: string; body: string }
interface CustomerList { id: string; name: string; ids: string[] }
export interface Settings { shopName: string; supplierPhone: string; defaultLowAt: number; pinSeconds: 5 | 10 | 30; pin: string }
export interface Data {
  version: number; generatedOn: string
  categories: Category[]; items: Item[]; repairs: RepairCode[]; sales: Sale[]; customers: Customer[]; preorders: Preorder[]
  udhar: Udhar[]; reorders: Reorder[]; expenses: Expense[]; workers: Worker[]; activity: Activity[]
  devices: Device[]; templates: Template[]; lists: CustomerList[]; settings: Settings
}

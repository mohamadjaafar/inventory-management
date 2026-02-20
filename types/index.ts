export type UserRole = 'admin' | 'manager' | 'viewer'
export type ItemStatus = 'in_stock' | 'low_stock' | 'ordered' | 'discontinued'

export interface Profile {
  id: string
  full_name: string | null
  username: string | null
  role: UserRole
  avatar_url: string | null
  created_at: string
}

export interface InventoryItem {
  id: string
  name: string
  description: string | null
  category: string
  quantity: number
  unit: string
  min_quantity: number
  price: number | null
  supplier: string | null
  sku: string | null
  status: ItemStatus
  location: string | null
  tags: string[]
  created_by: string
  created_at: string
  updated_at: string
  profiles?: Profile
}

export interface InventoryLog {
  id: string
  item_id: string
  user_id: string
  action: 'created' | 'updated' | 'deleted' | 'restocked' | 'adjusted'
  old_quantity: number | null
  new_quantity: number | null
  note: string | null
  created_at: string
  profiles?: Profile
  inventory_items?: InventoryItem
}

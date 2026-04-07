import { supabase } from './supabaseClient'

const makeEntity = (table) => ({
  list: async (orderBy = 'created_at', limit = null) => {
    const col = orderBy.startsWith('-') ? orderBy.slice(1) : orderBy
    const asc = !orderBy.startsWith('-')
    let query = supabase.from(table).select('*').order(col, { ascending: asc })
    if (limit) query = query.limit(limit)
    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },
  create: async (data) => {
    const { data: { user } } = await supabase.auth.getUser()
    const { data: result, error } = await supabase
      .from(table)
      .insert({ ...data, user_id: user.id })
      .select()
      .single()
    if (error) throw error
    return result
  },
  update: async (id, data) => {
    const { data: result, error } = await supabase
      .from(table).update(data).eq('id', id).select().single()
    if (error) throw error
    return result
  },
  delete: async (id) => {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
  },
})

export const db = {
  entities: {
    Product: makeEntity('products'),
    Supplier: makeEntity('suppliers'),
    Warehouse: makeEntity('warehouse'),
    Store: makeEntity('store'),
    Purchase: makeEntity('purchases'),
    Sale: makeEntity('sales'),
    Transfer: makeEntity('transfers'),
    Recipe: makeEntity('recipes'),
    ProductionBatch: makeEntity('production_batches'),
  }
}
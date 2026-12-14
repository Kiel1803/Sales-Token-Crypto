import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SECRET_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
})

export async function checkAuth(password: string): Promise<boolean> {
  const { data } = await supabase
    .from('product')
    .select('admin_password')
    .eq('id', 1)
    .single()
  return data?.admin_password === password
}

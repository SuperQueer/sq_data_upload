import { config } from 'dotenv'
import { createClient } from '@supabase/supabase-js'
// @ts-ignore
import { Database } from './database/types'

// Deletes all rows from `locations` whose type is 'business' or 'resource'.
// location_types / location_tags are left untouched.
//
// Usage:
//   SEED_ENV=dev  npx tsx src/delete_locations.ts                  (dry run, counts only)
//   SEED_ENV=prod CONFIRM=DELETE npx tsx src/delete_locations.ts   (actually deletes)

async function run() {
    const envPath = process.env.SEED_ENV === 'dev' ? '.env.dev' : '.env'
    const result = config({ path: envPath })
    console.log('SEED_ENV:', process.env.SEED_ENV)
    console.log('Loading env file:', envPath)
    console.log('dotenv error:', result.error ?? 'none')

    const supabase = createClient<Database>(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const types = ['business', 'resource'] as const
    const countAll = async () => {
        const counts: Record<string, number | null> = {}
        for (const t of types) {
            const { count, error } = await supabase
                .from('locations')
                .select('*', { count: 'exact', head: true })
                .eq('type', t)
            if (error) throw error
            counts[t] = count
        }
        return counts
    }

    console.log('locations before:', await countAll())

    if (process.env.CONFIRM !== 'DELETE') {
        console.log('Dry run: set CONFIRM=DELETE to actually delete.')
        return
    }

    // flagged_discoverable_items.item_id has a non-cascading FK to locations.
    const { data: locs, error: locsErr } = await supabase
        .from('locations')
        .select('id')
        .in('type', [...types])
    if (locsErr) throw locsErr
    const ids = (locs ?? []).map((l) => l.id)
    for (let i = 0; i < ids.length; i += 100) {
        const { error: flagErr } = await (supabase as any)
            .from('flagged_discoverable_items')
            .delete()
            .in('item_id', ids.slice(i, i + 100))
        if (flagErr) throw flagErr
    }

    const { count: deleted, error } = await supabase
        .from('locations')
        .delete({ count: 'exact' })
        .in('type', [...types])
    if (error) throw error
    console.log('rows deleted:', deleted)

    console.log('locations after:', await countAll())
}

run().catch((e) => {
    console.error('Delete failed:', e)
    process.exitCode = 1
})

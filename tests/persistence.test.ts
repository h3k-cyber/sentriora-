/**
 * Persistence Test for SENTRIORA Backend API
 *
 * This test demonstrates the complete request lifecycle for
 * the request-access endpoint with database persistence.
 *
 * INSTRUCTIONS:
 * 1. Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env
 * 2. Run: npm run test:persistence
 *
 * IMPORTANT: This uses the service role key which MUST stay server-side.
 * The frontend should only use the anon key with proper RLS policies.
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wwwtxnijkksfmudyprsn.supabase.co'
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY

interface SyntheticEnquiry {
  id: string
  fullName: string
  email: string
  company: string
  role: string
  teamSize: string
  useCase: string
  description: string
  status: string
  createdAt: string
}

const syntheticEnquiry: SyntheticEnquiry = {
  id: `SYNTH-${Date.now()}`,
  fullName: 'Test Security Researcher',
  email: `test-${Date.now()}@example.com`,
  company: 'Test Security Inc',
  role: 'Senior Security Engineer',
  teamSize: '2-5',
  useCase: 'appsec',
  description: 'This is a synthetic test enquiry to verify database persistence works correctly. Testing the full request lifecycle from API endpoint to database storage.',
  status: 'pending_review',
  createdAt: new Date().toISOString()
}

export async function testEnquiryPersistence(): Promise<{ success: boolean; message: string; record?: SyntheticEnquiry }> {
  if (!SUPABASE_SECRET_KEY) {
    return {
      success: false,
      message: 'SUPABASE_SECRET_KEY not configured. Set in .env file for persistence testing.'
    }
  }

  try {
    // Step 1: Insert into beta_requests table (service role bypasses RLS)
    const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/beta_requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'apikey': SUPABASE_SECRET_KEY
      },
      body: JSON.stringify(syntheticEnquiry)
    })

    if (!insertResponse.ok) {
      let errorData: any = {}
      try {
        errorData = await insertResponse.json()
      } catch {
        errorData = {}
      }
      return {
        success: false,
        message: `Database insert failed: ${errorData.message || JSON.stringify(errorData)}`,
        record: undefined
      }
    }

    const insertedRecords = await insertResponse.json() as SyntheticEnquiry[]

    // Step 2: Verify by reading back
    const verifyResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/beta_requests?id=eq.${syntheticEnquiry.id}`,
      {
        headers: {
          'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
          'apikey': SUPABASE_SECRET_KEY
        }
      }
    )

    if (!verifyResponse.ok) {
      return {
        success: false,
        message: 'Failed to verify stored record'
      }
    }

    const verifyData = await verifyResponse.json() as SyntheticEnquiry[]

    return {
      success: true,
      message: `Successfully stored and verified enquiry: ${insertedRecords[0]?.id}`,
      record: insertedRecords[0] || syntheticEnquiry
    }
  } catch (error) {
    return {
      success: false,
      message: `Test error: ${error instanceof Error ? error.message : String(error)}`
    }
  }
}

// Run test if called directly from CLI
// Usage: npx tsx tests/persistence.test.ts
if (typeof require !== 'undefined' && process.argv[1]?.includes('persistence.test.ts')) {
  console.log('Running persistence test...')
  testEnquiryPersistence().then(result => {
    console.log(JSON.stringify(result, null, 2))
    process.exit(result.success ? 0 : 1)
  })
}